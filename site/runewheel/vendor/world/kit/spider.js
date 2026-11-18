import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, ik2, turn, tufts, puff } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed } from "./rig.js";

const R = (...c) => c.map(hex);
export const PALETTES = {
  cave: {
    body: R("#08060a", "#141016", "#201a1e", "#2e2424", "#40322c", "#584536", "#765e48"),
    leg: R("#060508", "#100c10", "#1a1418", "#261e20", "#342a28", "#483a32", "#605040"),
    mark: R("#0e0a08", "#20160e", "#362612", "#503818", "#6c4e22", "#8e6830", "#b48a44"),
    eye: hex("#ffd070"), glow: hex("#ff9a30"), glowK: 0.35, fang: hex("#2a1a10"), fangTip: hex("#d8c8a8"), silk: hex("#d8d0c0"),
    rim: hex("#c8a878"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000"),
  },
  widow: {
    body: R("#040306", "#0a0810", "#14101c", "#1e1828", "#2a2238", "#3c3250", "#56486e"),
    leg: R("#030204", "#08060c", "#100c16", "#181220", "#221a2c", "#30263c", "#423652"),
    mark: R("#200204", "#46060a", "#7a0c12", "#b01418", "#e02420", "#ff5a3a", "#ffa078"),
    eye: hex("#ff4a3a"), glow: hex("#ff2010"), glowK: 0.5, fang: hex("#100808"), fangTip: hex("#c8b8b8"), silk: hex("#e8e4ec"),
    rim: hex("#8a7aa8"), dust: R("#14101c", "#2a2238", "#463a58", "#6a5a80"), shade: hex("#000000"),
  },
  frost: {
    body: R("#070b16", "#121c2e", "#22344c", "#3a5272", "#5c7c9e", "#94b4d0", "#e0f0fa"),
    leg: R("#06090f", "#0f1726", "#1c2a40", "#2e4260", "#4a6484", "#7896b4", "#b8d0e6"),
    mark: R("#0a1a2a", "#14385a", "#2268a0", "#3aa0d8", "#78d0f4", "#bcecff", "#ffffff"),
    eye: hex("#c8fcff"), glow: hex("#6fd4f4"), glowK: 0.6, fang: hex("#1c2a40"), fangTip: hex("#f4fbff"), silk: hex("#f4fbff"),
    rim: hex("#9fe8ff"), dust: R("#3a4a60", "#6a82a0", "#a8bed6", "#e4f0fa"), shade: hex("#02060e"),
  },
  venom: {
    body: R("#040806", "#0a140e", "#122016", "#1a2e1e", "#243e28", "#325436", "#46704a"),
    leg: R("#030604", "#08100a", "#0e1a10", "#142616", "#1c341e", "#284628", "#365c34"),
    mark: R("#0a1a04", "#183808", "#2a600e", "#40901a", "#64c02a", "#9cf04a", "#dcff9a"),
    eye: hex("#e0ff70"), glow: hex("#8aff30"), glowK: 0.55, fang: hex("#0a140a"), fangTip: hex("#d0e8b0"), silk: hex("#d8f0c8"),
    rim: hex("#9cf04a"), dust: R("#1a2214", "#2e3a24", "#4a5a3a", "#6e8058"), shade: hex("#000000"), drip: hex("#9cf04a"),
  },
};

export const { REEL, REEL_LEN, reelAt } = makeReel([["rise", 2.2], ["idle", 4.4], ["walk", 2.0], ["run", 1.4], ["idle", 0.6], ["wind", 0.8], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.5], ["stun", 2], ["idle", 0.6], ["die", 2.4]]);
export const ACTIONS = { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, rise: { dur: 2.2 }, die: { dur: 1.8 } };
const LEGS = ["n1", "n2", "n3", "n4", "f1", "f2", "f3", "f4"];
const ROOT = { n1: [4.2, 1.6], n2: [2.6, 2.2], n3: [0.8, 2.4], n4: [-1.2, 2.0] };
const HOME = { n1: 25, n2: 13, n3: -8, n4: -20, f1: 21, f2: 10, f3: -5.5, f4: -16.5 };
const LEN = { 1: [16.5, 16], 2: [14.5, 14], 3: [13.5, 13], 4: [15, 15.5] };
const TARSUS = 3.6;
const OFF = { n1: 0, n3: 0, f2: 0, f4: 0, n2: 0.5, n4: 0.5, f1: 0.5, f3: 0.5 };
const GAITS = {
  walk: { off: OFF, duty: 0.56, L: 9, lift: Object.fromEntries(LEGS.map((k) => [k, 3])), cad: 0.5 },
  run: { off: OFF, duty: 0.5, L: 14, lift: Object.fromEntries(LEGS.map((k) => [k, 4])), cad: 0.28 },
};
export const gaitFor = (speed) => (speed < 40 ? "walk" : "run");
export const groundSpeed = (state, speed = null) => gaitSpeed(GAITS[state], speed);

function base() {
  return {
    x: 0, y: 0, tilt: 0, abd: 0, pulse: 0, fang: 0.1, palp: 0, glow: 1, curl: 0, flip: 0, thread: null,
    feet: Object.fromEntries(LEGS.map((k) => [k, [HOME[k], 0]])), events: [],
  };
}
const ACT = {
  idle(P, st, t) {
    const D = 4.4, u = wrap(st, D);
    P.pulse = Math.sin((TAU * t) / 1.3);
    P.abd = 0.04 * Math.sin((TAU * t) / 2.6);
    P.y = 0.3 * Math.sin((TAU * t) / 2.6);
    P.fang = 0.1 + 0.25 * Math.max(0, Math.sin(t * 9)) * bump(u, 2.4, 3.0);
    P.palp = Math.sin(t * 7) * bump(u, 0.6, 1.6);
    const lf = bump(u, 0.9, 2.0), lh = bump(u, 3.2, 3.7);
    P.feet.n1 = [HOME.n1 - 4 * lf, -10 * lf + Math.sin(t * 13) * 0.8 * lf];
    P.feet.n4 = [HOME.n4 + 1.5 * lh, -2.5 * lh];
  },
  walk(P, st, t, o) {
    const { ph } = cycle(P, GAITS.walk, HOME, t, o.speed);
    P.y = -0.5 * Math.abs(Math.sin(2 * TAU * ph));
    P.abd = 0.05 * Math.sin(2 * TAU * ph - 0.8);
    P.palp = Math.sin(TAU * ph * 2);
  },
  run(P, st, t, o) {
    const { ph, period, vGround } = cycle(P, GAITS.run, HOME, t, o.speed, (leg, { p }) => {
      if (leg[0] === "n" && p < 0.2) P.events.push({ k: "dust", x: HOME[leg] + GAITS.run.L / 2, y: 0, age: p * GAITS.run.cad, life: 0.25, size: 1.2, seed: leg.charCodeAt(1) + Math.floor(t / GAITS.run.cad) * 5, vx: -GAITS.run.L / (GAITS.run.duty * GAITS.run.cad) });
    });
    P.y = -1 + 0.6 * Math.sin(2 * TAU * ph);
    P.tilt = 0.04;
    P.abd = 0.08 * Math.sin(2 * TAU * ph - 0.8) - 0.05;
    P.fang = 0.25;
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.8, u = clamp(st / dur), e = ease.outCubic(u), tr = smooth(0.6, 1, u);
    P.tilt = -0.45 * e;
    P.x = -2 * e;
    P.y = -1.5 * e;
    P.abd = 0.25 * e;
    P.fang = lerp(0.1, 1, e);
    P.glow = 1 + 1.4 * e;
    const wave = Math.sin(t * 14) * 0.8 * tr;
    P.feet.n1 = [lerp(HOME.n1, 16, e), lerp(0, -26, e) + wave];
    P.feet.f1 = [lerp(HOME.f1, 13, e), lerp(0, -24, e) - wave];
    P.feet.n2 = [lerp(HOME.n2, 13, e), lerp(0, -12, e) - wave];
    P.feet.f2 = [lerp(HOME.f2, 10, e), lerp(0, -11, e) + wave];
    P.palp = e;
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(2, 9, tr);
    const legsAt = (k, x) => {
      P.feet.n1 = [lerp(16, 28, k) + x * 0.5, lerp(-26, 0, ease.inQuad(k))];
      P.feet.f1 = [lerp(13, 25, k) + x * 0.5, lerp(-24, 0, ease.inQuad(k))];
      P.feet.n2 = [lerp(13, 17, k) + x * 0.4, lerp(-12, 0, k)];
      P.feet.f2 = [lerp(10, 14, k) + x * 0.4, lerp(-11, 0, k)];
    };
    if (st < T1) {
      const k = ease.outQuad(st / T1);
      Object.assign(P, { x: lerp(-2, X, k), y: lerp(-1.5, 0.5, k), tilt: lerp(-0.45, 0.2, k), abd: lerp(0.25, -0.1, k), fang: k < 0.7 ? 1 : (1 - k) / 0.3, glow: 2.4 });
      legsAt(k, P.x);
    } else if (st < T2) {
      const a = (st - T1) / (T2 - T1);
      Object.assign(P, { x: X, y: 0.5, tilt: 0.2 + 0.05 * Math.sin(a * TAU * 3), abd: -0.1 + 0.08 * Math.sin(a * TAU * 2), fang: 0, glow: 2 });
      legsAt(1, X);
    } else {
      const r = smooth(T2, T3, st), e = ease.inOutSine(r);
      Object.assign(P, { x: lerp(X, 0, e), y: lerp(0.5, 0, r), tilt: lerp(0.2, 0, e), abd: lerp(-0.1, 0, e), fang: 0.1, glow: lerp(2, 1, r) });
      for (const [k, a, b] of [["n1", 28 + X * 0.5, HOME.n1], ["f1", 25 + X * 0.5, HOME.f1], ["n2", 17 + X * 0.4, HOME.n2], ["f2", 14 + X * 0.4, HOME.f2]]) {
        const s = smooth(0.1, 0.8, r);
        P.feet[k] = [lerp(a, b, ease.inOutSine(s)), -2.5 * Math.sin(Math.PI * s)];
      }
    }
    if (st >= T1 + 0.03 && st < T1 + 0.45) for (const [k, s] of [["n1", 1], ["f1", 2]]) P.events.push({ k: "dust", x: 28 + X * 0.5 - (s - 1) * 3, y: 0, age: st - T1 - 0.03, life: 0.4, size: 1.8, seed: s * 31, vx: 0 });
    P.snap = st - T1;
  },
  hurt(P, st) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 7);
    P.x = -2.6 * imp;
    P.y = 1 * Math.max(0, imp);
    P.tilt = -0.2 * imp;
    P.abd = 0.25 * imp;
    P.fang = 0.6 * Math.max(0, imp);
    for (const k of LEGS) P.feet[k] = [HOME[k] + (HOME[k] > 0 ? 2 : -2) * Math.max(0, imp), 0];
  },
  stun(P, st, t) {
    Object.assign(P, { y: 2.2, tilt: 0.08, abd: 0.06 * Math.sin(t * 2), fang: 0.4, glow: 0.4 });
    for (const [i, k] of LEGS.entries()) {
      const tw = Math.max(0, Math.sin(t * (5 + i * 1.7) + i * 2)) ** 6;
      P.feet[k] = [HOME[k] + (HOME[k] > 0 ? 1.5 : -1.5), -2.5 * tw];
    }
  },
  rise(P, st, t) {
    const land = 1.25, d = ease.outQuad(clamp(st / land));
    P.y = st < land ? lerp(-62, 0, d) + 1.5 * Math.sin(st * 9) * (1 - d) : -1.5 * spring(st - land, 2, 7);
    P.x = st < land ? 1.2 * Math.sin(st * 3.2) * (1 - d) : 0;
    const open = smooth(land - 0.15, land + 0.5, st);
    P.curl = 0.75 * (1 - open);
    P.thread = { top: -80, fade: 1 - smooth(land + 0.3, 2.1, st) };
    P.glow = 0.6 + 0.8 * open;
    if (st > land) P.events.push({ k: "dust", x: 2, y: 0, age: st - land, life: 0.45, size: 3, seed: 77, vx: 0 });
  },
  die(P, st, t) {
    const flip = ease.inOutSine(smooth(0.05, 0.45, st)), curl = ease.outCubic(smooth(0.25, 1.0, st));
    P.flip = flip;
    P.y = 3.5 * flip;
    P.curl = curl;
    P.fang = 0.5;
    P.glow = 1 - smooth(0.3, 1.3, st);
    P.twitch = 0.6 * (jerk(st - 1.1, 5) + 0.6 * jerk(st - 1.45, 6));
    if (st > 0.4) P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.42, life: 0.5, size: 3, seed: 13, vx: 0 });
  },
};

export function poseOf(o, t) {
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = reelAt(t);
  if (state === "move") state = gaitFor(o.speed ?? 24);
  if (!ACT[state]) state = "idle";
  const P = base();
  ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P, st };
}

const GW = 112, GH = 100, GX = -46, GY = -94;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);

function bodyOf(P) {
  const C = [P.x + 3, -10 + P.y], tilt = P.tilt, sy = 1 - 2 * P.flip;
  const head = (x, y) => {
    const [rx, ry] = turn(x, y * sy, tilt);
    return [C[0] + rx, C[1] + ry];
  };
  const waist = head(-5, 0.5), aa = tilt + P.abd;
  const abd = (x, y) => {
    const [rx, ry] = turn(x, y * sy, aa);
    return [waist[0] + rx, waist[1] + ry];
  };
  return { C, head, abd, waist, tilt, aa };
}

function legOf(P, B, k) {
  const i = Number(k[1]), far = k[0] === "f", [rx, ry] = ROOT["n" + i], root = B.head(rx - (far ? 0.6 : 0), ry - (far ? 0.8 : 0));
  const [l1, l2] = LEN[i];
  let [fx, fy] = P.feet[k];
  if (P.curl) {
    const tuck = [root[0] + (i <= 2 ? 3 : -3) - (i - 2.5) * 1.2, root[1] + (P.flip > 0.5 ? -6 : 5)];
    const tw = P.twitch ? P.twitch * Math.sin(i * 2.1 + (far ? 1 : 0)) * 3 : 0;
    [fx, fy] = lerp2([fx, fy], [tuck[0] + tw, tuck[1] - Math.abs(tw)], P.curl);
  }
  const side = fx >= root[0] ? 1 : -1, ank = [fx - side * 1.2, fy - TARSUS * (P.flip ? -0.6 : 1)];
  const flipBend = P.flip > 0.5 ? -1 : 1;
  const { j, e } = ik2(root[0], root[1], ank[0], ank[1], l1, l2, (side > 0 ? -1 : 1) * flipBend);
  const tip = [e[0] + (fx - ank[0]), e[1] + (fy - ank[1])];
  return { k, i, far, root, knee: j, ank: e, tip };
}

function paintLeg(L, pal) {
  const { root, knee, ank, tip } = L;
  F.begin().tube([root, knee, ank, tip], [1.25, 0.85, 0.6, 0.4]);
  F.ellipse(knee[0], knee[1], 1.15, 1.15).ellipse(ank[0], ank[1], 0.8, 0.8);
  const top = [lerp2(root, knee, 0.25), lerp2(root, knee, 0.95), lerp2(knee, ank, 0.1), lerp2(knee, ank, 0.7)];
  tufts(F, top, 1, 3, 1.5, 0.9, (x, y) => F.has(x, y), L.i * 7 + (L.far ? 3 : 0), 0.45, 0.4);
  const jn = (x, y) => Math.min(Math.hypot(x - knee[0], y - knee[1]), Math.hypot(x - ank[0], y - ank[1]));
  F.paint({ R: 1, far: L.far ? 1 : 0, slope: 1.3, mat: (x, y) => (jn(x, y) < 1.2 ? pal.mark : pal.leg) });
}

function paintBody(P, B, pal) {
  const s = 1 + 0.025 * P.pulse;
  F.begin().ellipse(...B.abd(-6.8, -1.4), 7.2 * s, 5.6 * s, B.aa - 0.18).poly([B.abd(-12.8, -2.0), B.abd(-14.4, -1.0), B.abd(-12.8, 0.2)]);
  const rim = [];
  for (let a = -2.6; a <= 0.4; a += 0.25) rim.push(B.abd(-6.8 + Math.cos(a) * 7.2 * s, -1.4 + Math.sin(a) * 5.6 * s));
  tufts(F, rim, 1, rim.length - 1, 1.8, 1.0, (x, y) => F.has(x, y), 51, 0.6, 0.5);
  F.bump(...B.abd(-6.5, -3.5), 4, 3, 0.8, B.aa);
  F.paint({
    R: 4,
    slope: 1.1,
    jag: (x, y) => 0.04 * (((x * 0.7 + y) / 2) % 1),
    mat: (x, y) => {
      const [u, v] = turn(x - B.waist[0], y - B.waist[1], -B.aa);
      const c = (u + 15) % 3.4, top = v < -3.8 + Math.abs(c - 1.7) * 0.9 && v > -7.4 && u < -2.5 && u > -14;
      if (top && c > 0.6 && c < 2.6) return pal.mark;
      if (v > 2.8 && u > -11 && u < -5 && Math.abs(u + 8) < (v - 2.8) * 1.1 + 0.8) return pal.mark;
      return pal.body;
    },
  });
  F.begin().tube([B.waist, B.head(-3.6, 0.2)], [1.3, 1.6]).ellipse(...B.head(0, -0.4), 5.2, 3.7, B.tilt).ellipse(...B.head(4.2, 0.2), 2.6, 2.4, B.tilt);
  F.bump(...B.head(-0.5, -1.8), 3, 1.2, 0.8, B.tilt);
  F.paint({ R: 2.4, slope: 1.2, mat: () => pal.body });
  const pp = P.palp * 0.4;
  F.begin().tube([B.head(5.2, 1.2), B.head(7.2 + pp, 2.4), B.head(8.2, 4.4 - pp)], [0.7, 0.6, 0.55]).paint({ R: 0.8, mat: () => pal.leg });
}

function paintFace(P, B, pal) {
  for (const [dx, sp] of [[-0.6, -1], [0.4, 1]]) {
    const o = P.fang * 0.55 * sp, base = B.head(5.6 + dx, 1.8);
    const mid = B.head(6.6 + dx + Math.sin(o) * 1.5, 3.8 + Math.cos(o) * 0.4), tip = B.head(6.0 + dx + Math.sin(o) * 3.2 - 0.6, 5.6);
    F.begin().tube([base, mid], [1.05, 0.85]).paint({ R: 0.9, far: sp < 0 ? 1 : 0, mat: () => pal.leg });
    F.set(Math.round(mid[0]), Math.round(mid[1]) + 1, pal.fang);
    F.set(Math.round(tip[0]), Math.round(tip[1]), pal.fangTip);
  }
  const eyes = [[5.0, -1.2, 1], [3.8, -1.8, 1], [3.2, -2.9, 0], [4.6, -2.6, 0]], pts = [];
  for (const [x, y, big] of eyes) {
    const [ex, ey] = B.head(x, y).map(Math.round);
    F.set(ex, ey, pal.fang);
    if (big) F.set(ex, ey - 1, pal.fang), F.set(ex + 1, ey, pal.fang);
    F.set(ex, ey - (big ? 1 : 0), P.glow > 0.2 ? pal.eye : pal.body[2]);
    pts.push([ex, ey]);
  }
  return pts;
}

export function draw(p, o, t) {
  const pal = typeof o.palette === "object" && o.palette?.body ? o.palette : PALETTES[o.palette] ?? PALETTES.cave;
  const { state, P, st } = poseOf(o, t), B = bodyOf(P);
  F.clear();
  const legs = Object.fromEntries(LEGS.map((k) => [k, legOf(P, B, k)]));
  for (const k of ["f4", "f3", "f2", "f1"]) paintLeg(legs[k], pal);
  paintBody(P, B, pal);
  for (const k of ["n4", "n3", "n2", "n1"]) paintLeg(legs[k], pal);
  const eyes = paintFace(P, B, pal);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3 });
  const high = clamp(-P.y / 40);
  if (o.shadow !== false) softShadow(p, P.x - 1, 0.5, 15 * (1 - high * 0.6), 2.4, pal.shade, 0.42 * (1 - high));
  if (P.thread && P.thread.fade > 0) {
    const [sx, sy] = B.abd(-6.5, -6.8);
    for (let y = Math.ceil(P.thread.top); y < sy; y++) p.dot(sx + Math.sin(y * 0.3 + t) * 0.15, y, pal.silk, 0.55 * P.thread.fade);
  }
  if (o.flash) {
    G.recolor(() => hex("#ffffff"));
    G.draw(p);
    return;
  }
  G.draw(p);
  if (P.glow > 0.2) for (const [ex, ey] of eyes.slice(0, 2)) p.glow(ex, ey - 1, 2.5 + P.glow, pal.glow, pal.glowK * Math.min(1.4, P.glow) * 0.6);
  if (P.snap != null && P.snap >= -0.01 && P.snap < 0.09) {
    const [mx, my] = B.head(7.2, 5.4), k = clamp(P.snap / 0.09);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.dot(mx + 1 + i + k * 3, my + s * (1.2 + i * 0.6 + k * 2), pal.fangTip, 1 - k);
  }
  if (pal.drip && state !== "die")
    for (let i = 0; i < 2; i++) {
      const k = wrap(t * 0.8 + i * 0.5, 1), [fx, fy] = B.head(6.0 + i * 0.8, 5.8), y = fy + 1 + 40 * (k * 0.4) ** 2;
      if (y < 0) p.dot(fx, y, pal.drip, 0.9), p.glow(fx, y, 2, pal.drip, 0.25);
    }
  for (const e of P.events) if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
}

export const spiderFx = beastFx(
  {
    name: "Giant Spider",
    desc: "A great spider in every action: feeling the air with a raised leg, scuttling, running, rearing with its fangs spread and lunging, hurt, stunned, let down on a thread from above and dying on its back with its legs curled in.",
    tags: ["critter", "monster", "spider", "beast", "loop"],
    size: [112, 100],
    origin: [46, 94],
    duration: REEL_LEN,
    options: { palette: "cave", seed: 1 },
  },
  draw,
);

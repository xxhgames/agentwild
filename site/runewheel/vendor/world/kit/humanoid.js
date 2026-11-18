import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, turn, tufts, puff } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed, bipedRig } from "./rig.js";

const TORSO = [[-4.6, 1.4], [-5, -3], [-4.4, -8], [-4.8, -12.5], [-3.8, -16], [-1.6, -18.4], [1.6, -18.8], [4.6, -17.4], [6.2, -14], [6.4, -10], [6.6, -6], [5.6, -2], [3.6, 1.6], [0, 2.6]];
const saw = (v) => v - Math.floor(v) - 0.5;
export const skinJag = (a) => (x, y) => a * saw((x * 0.6 + y * 0.5) / 2.4);
export const place = (ax, ay, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return (x, y) => [ax + x * c - y * s, ay + x * s + y * c];
};

export function makeHumanoid(S) {
  const B = { sx: 1, sy: 1, gut: 0, lean: 0.12, hunch: 1, hs: 1, ...S.body };
  if (!B.float) B.hipY = Math.min(B.hipY, (B.thigh + B.shin) * 0.96 + B.ankle - 0.6 * B.sy);
  const L = { thigh: [3, 2.2], shin: [2.1, 1.5], upper: [2.2, 1.7], fore: [1.7, 1.3], fist: 1.6, foot: 1, ...S.limb };
  const sz = (B.sx + B.sy) / 2, sc = (v) => v * sz, s2 = (x, y) => [x * sz, y * sz];
  const RIG = bipedRig({ hipY: B.hipY, thigh: B.thigh, shin: B.shin, ankle: B.ankle, upper: B.upper, fore: B.fore, hip: { n: [0.6 * B.sx, -0.4 * B.sy], f: [-0.8 * B.sx, -0.6 * B.sy] }, sh: { n: [1.2 * B.sx, -16 * B.sy], f: [-1.2 * B.sx, -16.3 * B.sy] }, hunch: [-9 * B.sy, 2.2 * B.sx] });
  const torso = TORSO.map(([x, y]) => [x * B.sx + (x > 4 && y > -12 && y < -1 ? B.gut * Math.sin(((y + 12) / 11) * Math.PI) * 1.6 : 0), y * B.sy]);
  const neck = [1.8 * B.sx, -18.2 * B.sy];
  const home = S.home ?? { n: sc(3.2), f: sc(-2.6) };
  const rest = S.rest ?? { n: s2(2.8, 15.4), f: s2(-1, 15.8) };
  const g = S.gaits ?? {
    walk: { off: { n: 0, f: 0.5 }, duty: 0.6, L: sc(9), lift: { n: sc(2.8), f: sc(2.8) }, cad: 0.9 + sz * 0.15 },
    run: { off: { n: 0, f: 0.5 }, duty: 0.38, L: sc(16), lift: { n: sc(4.6), f: sc(4.6) }, cad: 0.5 + sz * 0.08 },
  };
  const runAt = S.runAt ?? 34;
  const W0 = S.weapon?.rest ?? 1.1, float = B.float, hover = float ? float.hover ?? 6 : 0;
  const heavy = B.sx > 1.2;

  function base() {
    return {
      x: 0, y: -hover, lean: B.lean, hunch: B.hunch, neck: -1.15, head: 0.06, jaw: 0.08, eye: "open", glow: 1, open: 0,
      feet: { n: [home.n, 0], f: [home.f, 0] }, toe: { n: 0, f: 0 }, hand: { n: [...rest.n], f: [...rest.f] }, curl: { n: 1, f: 1 },
      weapon: W0, flare: 0, events: [],
    };
  }
  const BLOWS = {
    swing: { wind: [s2(-1, -9), s2(-2.4, -8.4), -2.2, -0.1], hit: [s2(9, 12), s2(7, 13), 0.9, 0.5] },
    chop: { wind: [s2(-0.5, -10), s2(-2, -6), -2.3, -0.12], hit: [s2(10, 10), s2(6, 11), 0.7, 0.45] },
    thrust: { wind: [s2(-4, 7), s2(-1, 8), 0.12, -0.12], hit: [s2(11, 6.5), s2(6, 7.5), 0.04, 0.4] },
    cast: { wind: [s2(4, -3), s2(1, 9), -1.3, -0.08], hit: [s2(10, 5), s2(2, 10), -0.2, 0.25] },
    slam: { wind: [s2(1.5, -8), s2(-0.5, -8), -1.6, -0.15], hit: [s2(9, 14), s2(7, 14.5), 1.0, 0.55] },
    hook: { wind: [s2(-2, -7), s2(-1, 12), -2.6, -0.08], hit: [s2(10, 8), s2(-1, 12), 1.25, 0.4] },
    pinch: { wind: [s2(6, -1), s2(-1, 12), -0.6, -0.05], hit: [s2(11.5, 5), s2(-1, 12), 0.1, 0.3] },
  };
  const blowOf = (anim) => {
    const M = anim != null ? S.moves?.[anim] : null, style = typeof M === "string" ? M : M?.like ?? S.attack ?? "swing";
    const BS = BLOWS[style] ?? BLOWS.swing;
    return { style, M: typeof M === "object" ? M : null, wind: M?.wind ?? BS.wind, hit: M?.hit ?? BS.hit, hold: M?.hold ?? 0 };
  };
  const ACT = {
    idle(P, st, t) {
      const D = 4.4, u = wrap(st, D);
      P.x = 0.4 * Math.sin((TAU * t) / 2.8);
      if (!B.undead) P.y += sc(0.25) * (Math.sin((TAU * t) / (heavy ? 2.2 : 1.5)) * 0.5 + 0.5);
      if (float) P.y += Math.sin((TAU * t) / 2.4) * 1.4;
      P.head = 0.06 + 0.22 * bump(u, 0.8, 1.6) - 0.25 * bump(u, 2.2, 3.0) + (B.undead ? 0.3 * jerk(u - 3.6, 4) : 0);
      P.eye = !B.undead && u > 3.9 && u < 3.98 ? "shut" : "open";
      P.hand.n = [rest.n[0] + sc(0.5) * Math.sin((TAU * t) / 2.8 - 0.7), rest.n[1]];
      P.flare = Math.sin((TAU * t) / 2.4);
    },
    walk(P, st, t, o) {
      if (float) return ACT.drift(P, st, t, 0.6);
      const { ph } = cycle(P, g.walk, home, t, o.speed, heavy ? (leg, { p }) => p < 0.15 && P.events.push({ k: "dust", x: home[leg] + g.walk.L / 2, y: 0, age: p * g.walk.cad, life: 0.4, size: 2, seed: leg.charCodeAt(0) + Math.floor(t / g.walk.cad) * 9, vx: -g.walk.L / (g.walk.duty * g.walk.cad) }) : null);
      P.y = sc(heavy ? 0.8 : 0.5) * Math.cos(2 * TAU * ph);
      P.lean = B.lean + 0.04;
      P.head = 0.06 + 0.05 * Math.sin(2 * TAU * ph);
      P.hand.n = [rest.n[0] + sc(2.2) * Math.sin(TAU * ph), rest.n[1]];
      P.hand.f = [rest.f[0] - sc(2.2) * Math.sin(TAU * ph), rest.f[1]];
    },
    run(P, st, t, o) {
      if (float) return ACT.drift(P, st, t, 1);
      const { ph } = cycle(P, g.run, home, t, o.speed, (leg, { p }) => p < 0.2 && P.events.push({ k: "dust", x: home[leg] + g.run.L / 2, y: 0, age: p * g.run.cad, life: 0.3, size: heavy ? 2.6 : 1.6, seed: leg.charCodeAt(0) + Math.floor(t / g.run.cad) * 7, vx: -g.run.L / (g.run.duty * g.run.cad) }));
      P.y = -sc(0.9) * Math.abs(Math.sin(2 * TAU * ph)) + sc(0.4);
      P.lean = B.lean + 0.28;
      P.head = 0.1;
      P.hand.n = [rest.n[0] + sc(3.5) * Math.sin(TAU * ph), rest.n[1] - sc(3)];
      P.hand.f = [rest.f[0] - sc(4) * Math.sin(TAU * ph), rest.f[1] - sc(3)];
    },
    drift(P, st, t, k) {
      P.y = -hover - 1.2 * Math.sin(t * 2.6);
      P.lean = B.lean + 0.15 * k;
      P.flare = -0.6 * k + 0.25 * Math.sin(t * 5);
      P.hand.f = [rest.f[0] - sc(1.5), rest.f[1] - sc(1)];
    },
    wind(P, st, t, o) {
      const u = clamp(st / (o.dur ?? 0.8)), e = ease.outCubic(u), tr = smooth(0.6, 1, u), BL = blowOf(o.anim), style = BL.style;
      const [hn, hf, wa, ln] = BL.wind;
      P.hand.n = lerp2(rest.n, hn, e);
      P.hand.f = lerp2(rest.f, hf, e);
      P.weapon = lerp(W0, wa, e);
      P.lean = lerp(B.lean, ln, e);
      P.head = lerp(0.06, -0.12, e);
      P.jaw = lerp(0.08, 0.5, e);
      P.glow = 1 + 1.3 * e;
      P.open = e;
      P.x = -sc(1) * e + Math.sin(t * 50) * 0.3 * tr;
      if (style === "thrust") P.feet.n[0] += sc(2) * e;
      if (float) P.y = -hover - 2 * e;
      P.charge = e;
      BL.M?.pose?.(P, st, { e, k: 0, r: 0, wind: true }, { rest, home, sc, s2, W0 });
    },
    strike(P, st, t, o) {
      const BL = blowOf(o.anim), style = BL.style, T1 = 0.09, T2 = 0.26 + BL.hold, T3 = 0.75 + BL.hold, X = sc(lerp(1, 5, o.travel ?? 1));
      const k = st < T1 ? (style === "slam" || style === "swing" || style === "chop" ? ease.inQuad(st / T1) : ease.outQuad(st / T1)) : 1, r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st));
      const [hn, hf, wa, ln] = BL.wind, [hn2, hf2, wa2, ln2] = BL.hit;
      P.hand.n = lerp2(lerp2(hn, hn2, k), rest.n, r);
      P.hand.f = lerp2(lerp2(hf, hf2, k), rest.f, r);
      P.weapon = lerp(lerp(wa, wa2, k), W0, r);
      P.lean = lerp(lerp(ln, ln2, k), B.lean, r);
      P.x = lerp(lerp(-sc(1), X, k), 0, r);
      P.head = lerp(lerp(-0.12, 0.2, k), 0.06, r);
      P.jaw = lerp(0.5, 0.08, r);
      P.open = style === "pinch" ? (st < T1 ? 1 - k : 0) : lerp(1, 0, k);
      P.glow = lerp(2.3, 1, r);
      if (!float) {
        P.feet.n = [lerp(home.n + sc(style === "thrust" ? 7 : 4) * k, home.n, smooth(0.1, 0.7, r)), -sc(2) * bump(st, 0, 0.18) - sc(1.8) * bump(r, 0.1, 0.7)];
        if (heavy || style === "slam") P.y = lerp(sc(1.4) * k, 0, r);
      } else P.y = -hover - 2 + 2 * k;
      P.slash = st;
      if (st >= T1 && !BL.M?.quiet && (style === "slam" || (heavy && (style === "swing" || style === "chop")))) P.events.push({ k: "slam", age: st - T1 });
      if (style === "cast" && st >= T1 * 0.5) P.events.push({ k: "cast", age: st - T1 * 0.5 });
      P.style = style;
      BL.M?.pose?.(P, st, { e: 1, k, r }, { rest, home, sc, s2, W0 });
    },
    phase(P, st, t) {
      if (S.roar) return S.roar(P, st, t, { rest, home, sc, s2, W0 });
      const u = smooth(0, 0.25, st) * (1 - smooth(0.95, 1.2, st)), q = Math.sin(t * 40) * 0.4 * u;
      P.hand.n = lerp2(rest.n, s2(7 + q, -6), u);
      P.hand.f = lerp2(rest.f, s2(-6, -4 + q), u);
      P.weapon = lerp(W0, -1.9, u);
      P.lean = lerp(B.lean, -0.22, u);
      P.head = lerp(0.06, -0.45, u);
      P.jaw = lerp(0.08, 1, u);
      P.glow = 1 + 1.6 * u;
      P.open = u;
      P.x = q;
    },
    hurt(P, st) {
      const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 7);
      P.x = -sc(2.2) * imp;
      P.lean = B.lean - 0.3 * imp;
      P.head = 0.06 - 0.5 * imp;
      P.jaw = 0.08 + 0.45 * Math.max(0, imp);
      P.hand.n = [rest.n[0] - sc(2.5) * imp, rest.n[1] - sc(2.5) * Math.max(0, imp)];
      P.hand.f = [rest.f[0] - sc(2.5) * imp, rest.f[1] - sc(2) * Math.max(0, imp)];
      P.eye = st < 0.2 ? "shut" : "open";
      if (!float) P.feet.f = [home.f - sc(2.4) * smooth(0.06, 0.3, st), -sc(1.4) * bump(st, 0.06, 0.3)];
    },
    stun(P, st, t) {
      const w = Math.sin((TAU * t) / 1.8);
      Object.assign(P, { x: 0.8 * w, lean: B.lean + 0.1 + 0.05 * w, head: 0.4 + 0.25 * w, neck: -0.95, jaw: 0.4, eye: "dizzy", glow: 0.45 });
      P.y = float ? -hover * 0.5 : sc(1.2);
      P.hand.n = [rest.n[0] + sc(1.5) * Math.sin((TAU * t) / 1.8 - 0.8), rest.n[1] + 0.5];
      P.hand.f = [rest.f[0] + sc(1.5) * Math.sin((TAU * t) / 1.8 - 1.2), rest.f[1] + 0.5];
      if (!float) P.feet = { n: [home.n + sc(1.4), 0], f: [home.f - sc(1.4), 0] };
      P.stars = B.undead ? null : t;
    },
    die(P, st) {
      const r0 = (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 9)) * (1 - smooth(0.1, 0.25, st));
      const k = ease.inOutSine(smooth(0.1, 0.55, st)), f = ease.inQuad(smooth(0.55, 1.05, st));
      P.x = -sc(2) * r0 + sc(2) * f;
      P.y = float ? lerp(-hover, B.hipY * 0.75, k) + B.hipY * 0.2 * f : B.hipY * 0.48 * k + B.hipY * 0.4 * f;
      P.lean = B.lean - 0.2 * r0 + 0.2 * k + 1.1 * f;
      P.feet = { n: [lerp(home.n, -sc(6), k) - sc(12) * f, 0], f: [lerp(home.f, -sc(8.5), k) - sc(12) * f, 0] };
      P.toe = { n: 0.9 * k, f: 0.9 * k };
      P.head = 0.06 - 0.4 * r0 + 0.3 * k + 0.35 * f;
      P.neck = -1.15 + 0.3 * k + 0.6 * f;
      P.jaw = 0.4;
      P.hand.n = lerp2(rest.n, s2(9, 14 - 4 * f), k);
      P.hand.f = lerp2(rest.f, s2(7, 14 - 4 * f), k);
      P.weapon = lerp(W0, 0.1, k);
      P.eye = st > 0.9 ? "shut" : "dizzy";
      P.glow = 1 - k;
      P.flare = -0.5 * k;
      for (const [at, x, s] of [[0.55, sc(2), 2.2], [1.05, sc(12), heavy ? 4 : 2.6], [1.07, sc(2), heavy ? 3.4 : 2.2]]) P.events.push({ k: "dust", x, y: 0, age: st - at, life: 0.5, size: s, seed: Math.round(at * 97) + Math.round(x), vx: 0 });
    },
  };
  if (S.farStill) for (const k of ["wind", "strike"]) {
    const f = ACT[k];
    ACT[k] = (P, st, t, o) => (f(P, st, t, o), (P.hand.f = [...rest.f]));
  }
  if (S.sig) ACT[S.sig.name] = (P, st, t) => S.sig.pose(P, st, t, { rest, home, sc, s2, W0 });

  const REEL = makeReel([["idle", 4.4], ["walk", 2.2], ["run", 1.6], ...(S.sig ? [[S.sig.name, S.sig.D ?? 2.2]] : []), ["wind", 0.8], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]);
  const ACTIONS = { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.3 }, phase: { dur: 1.2 }, ...(S.sig ? { [S.sig.name]: { loop: true } } : {}) };
  const gaitFor = (speed) => (speed < runAt ? "walk" : "run");
  const groundSpeed = (state, speed = null) => (float ? 0 : gaitSpeed(g[state], speed));
  function poseOf(o, t) {
    let state = o.state, st = o.st ?? 0, dur = o.dur;
    if (state == null) [state, st, dur] = REEL.reelAt(t);
    if (state === "move") state = gaitFor(o.speed ?? 12);
    if (!ACT[state] || state === "drift") state = "idle";
    const P = base();
    ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
    return { state, P, st };
  }

  const GW = Math.round(110 * Math.max(1, sz * 0.9)), GH = Math.round(90 * Math.max(1, sz * 0.85) * (S.tall ?? 1)), GX = -Math.round(GW * 0.42), GY = -Math.round(GH * 0.9);
  const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
  const along = (p, a, b) => {
    const v = [b[0] - a[0], b[1] - a[1]];
    return ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] * v[0] + v[1] * v[1] || 1);
  };

  function paintLeg(ctx, Lg) {
    const { H, K: Kn, A, toe } = Lg;
    F.begin().tube([H, Kn, A], [L.thigh[0], L.thigh[1], L.shin[1]]);
    F.bump(...lerp2(H, Kn, 0.4), L.thigh[0] * 1.2, L.thigh[0] * 0.8, L.thigh[0] * 0.4, Math.atan2(Kn[1] - H[1], Kn[0] - H[0])).bump(...lerp2(Kn, A, 0.3), L.shin[0], L.shin[0] * 0.8, L.shin[0] * 0.3);
    const fs = L.foot, foot = [[-1.6, -0.4], [1.4, -0.9], [4.4, 0], [4.8, 1.3], [-1.6, 1.55]].map(([x, y]) => turn(x * fs * 1.15, y * fs, toe)).map(([x, y]) => [A[0] + x, A[1] + y]);
    F.poly(foot);
    F.paint({ R: Math.max(1.2, L.thigh[0] * 0.6), far: Lg.far ? 1 : 0, jag: skinJag(0.03), mat: (x, y) => ctx.pal[S.legMat ? S.legMat(along([x, y], H, A), ctx, y > A[1] - 1) : y > A[1] - 1 ? "boot" in ctx.pal ? "boot" : "skin" : "skin"] ?? ctx.pal.skin });
  }
  function paintArm(ctx, A) {
    const { S: Sh, E, W } = A, u = [W[0] - E[0], W[1] - E[1]], ul = Math.hypot(...u) || 1;
    F.begin().tube([Sh, E, W], [L.upper[0], L.upper[1], L.fore[1]]);
    F.bump(...lerp2(Sh, E, 0.4), L.upper[0] * 1.2, L.upper[0] * 0.8, L.upper[0] * 0.5, Math.atan2(E[1] - Sh[1], E[0] - Sh[0]));
    const fist = [W[0] + (u[0] / ul) * L.fist * 0.7, W[1] + (u[1] / ul) * L.fist * 0.7];
    const own = !A.far && S.nearHand;
    if (!own) F.ellipse(fist[0], fist[1], L.fist, L.fist * 0.85);
    F.paint({ R: Math.max(1, L.upper[0] * 0.6), far: A.far ? 1 : 0, jag: skinJag(0.03), mat: (x, y) => ctx.pal[S.armMat ? S.armMat(along([x, y], Sh, W), ctx) : "skin"] ?? ctx.pal.skin });
    if (own) S.nearHand(ctx, A, fist);
    return fist;
  }
  function paintRobe(ctx) {
    const { T } = ctx, R0 = B.robe ?? {}, fl = (R0.flare ?? 1) * sz;
    const sway = ctx.P.flare * 2.4 * sz;
    const shape = (len) => [T(-5 * B.sx, -2), T(5.6 * B.sx, -2), T(5.4 * B.sx + 2 * fl + sway * 0.4, len * 0.55), T(4 * fl + sway, len), T(-1 + sway * 1.3, len + 1), T(-5 * fl + sway * 1.6, len * 0.92), T(-5.4 * B.sx - fl + sway * 0.6, len * 0.4)];
    let len = (R0.len ?? B.hipY * 0.95) + (float ? hover * 0.4 : 0), pts = shape(len);
    if (float)
      for (let i = 0; i < 3; i++) {
        const low = Math.max(...pts.map((q) => q[1])), dy = (shape(len + 1)[4][1] - pts[4][1]) || 1;
        if (low >= -1.3 || dy <= 0.2) break;
        len += (-1.3 - low) / dy;
        pts = shape(len);
      }
    F.begin().poly(pts);
    tufts(F, [pts[3], pts[4], pts[5]], 1, 2, 1.7, 1.6, (x, y) => F.has(x, y), 71, 0.8, 0.3);
    F.paint({ R: 2.4 * sz, jag: skinJag(0.05), mat: (x, y) => ctx.pal[S.robeMat ? S.robeMat(x, y, ctx) : "cloth"] ?? ctx.pal.skin });
  }

  function draw(p, o, t) {
    const pal = typeof o.palette === "object" && o.palette?.skin ? o.palette : S.palettes[o.palette] ?? Object.values(S.palettes)[0];
    const { state, P } = poseOf(o, t), { to: T, from } = RIG.frame(P);
    F.clear();
    const arms = { f: RIG.armOf(P, T, "f"), n: RIG.armOf(P, T, "n") };
    if (S.weapon?.twoHand) {
      const [nx, ny] = arms.n.W, back = S.weapon.grip ?? 5, gp = [nx - Math.cos(P.weapon) * back, ny - Math.sin(P.weapon) * back], sf = arms.f.S;
      P.hand.f = [gp[0] - sf[0], gp[1] - sf[1]];
      arms.f = RIG.armOf(P, T, "f");
    }
    const legs = { f: RIG.legOf(P, T, "f"), n: RIG.legOf(P, T, "n") };
    const ctx = { F, T, from, P, pal, t, K: S, state, arms, legs, sc, s2, o };
    const farFist = paintArm(ctx, arms.f);
    if (!float) paintLeg(ctx, legs.f);
    S.back?.(ctx);
    F.begin().poly(torso.map(([x, y]) => T(x, y)));
    F.bump(...T(2.6 * B.sx, -13 * B.sy), 3.4 * B.sx, 2.6 * B.sy, heavy ? 1.2 : 0.6).bump(...T(-2 * B.sx, -13 * B.sy), 3 * B.sx, 3.4 * B.sy, 0.6).bump(...T(4 * B.sx, -6 * B.sy), 3 * B.sx, 3 * B.sy, heavy ? 0.9 : 0.4);
    F.paint({ R: heavy ? 5 : 3, jag: skinJag(0.04), mat: (x, y) => {
      const [tx, ty] = from(x, y);
      return pal[S.torsoMat ? S.torsoMat(tx / B.sx, ty / B.sy, ctx) : "skin"] ?? pal.skin;
    } });
    if (B.robe || float) paintRobe(ctx);
    S.torso?.(ctx);
    if (S.farHand) S.farHand(ctx, arms.f, farFist);
    if (!float) paintLeg(ctx, legs.n);
    const NB = T(...neck), hs = B.hs, nl = B.neckLen ?? 2.4, HJ = [NB[0] + Math.cos(P.neck) * nl * hs, NB[1] + Math.sin(P.neck) * nl * hs];
    ctx.Hf = (x, y) => {
      const [rx, ry] = turn(x * hs, y * hs, P.head);
      return [HJ[0] + rx, HJ[1] + ry];
    };
    ctx.Hinv = (x, y) => turn(x - HJ[0], y - HJ[1], -P.head).map((v) => v / hs);
    ctx.NB = NB;
    ctx.HJ = HJ;
    const face = S.head(ctx);
    const fist = paintArm(ctx, arms.n);
    const tip = S.weapon ? S.weapon.draw(ctx, fist, P.weapon) : fist;
    ctx.tip = tip;
    ctx.fist = fist;
    F.contact();
    F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.25, clipY: float ? null : 0 });
    const air = clamp(-P.y / 10);
    if (o.shadow !== false) softShadow(p, P.x + (state === "die" ? 4 : 1), 0.5, sc(8) * (state === "die" ? 1.6 : 1) * (1 - air * 0.3), 2.2, pal.shade, 0.42 * (1 - air * 0.4));
    if (o.flash) {
      G.recolor(() => hex("#ffffff"));
      G.draw(p);
      return;
    }
    G.draw(p);
    if (face?.eye && P.eye !== "shut" && pal.glowK) p.glow(face.eye[0] + 0.5, face.eye[1], 2 + P.glow, pal.glow, pal.glowK * Math.min(1.4, P.glow) * 0.6);
    if (P.slash != null && P.slash > 0.02 && P.slash < 0.18 && (P.style ?? S.attack) !== "cast") {
      const k = (P.slash - 0.02) / 0.16;
      for (let i = 0; i < 5; i++) p.dot(tip[0] - Math.cos(P.weapon) * 0 - i * 1.5, tip[1] - 1 - i * 0.9, pal.tooth ?? hex("#ffffff"), (1 - k) * (1 - i / 5));
    }
    for (const e of P.events) {
      if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
      if (e.k === "slam" && e.age < 0.6) {
        const cx = Math.round(tip[0]);
        for (const s of [-1, 1]) puff(p, cx + s * (3 + 12 * ease.outCubic(e.age / 0.6)), 0, e.age, 0.6, 61 + s, heavy ? 4 : 3, pal.dust, 0);
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (rand(9, i) - 0.5) * 2.2, spd = 20 + rand(10, i) * 24, y = -1 + Math.sin(a) * spd * e.age + 90 * e.age * e.age;
          if (y < 0) p.dot(cx + Math.cos(a) * spd * e.age, y, pal.dust[1 + (i % 3)], 1);
        }
      }
      if (e.k === "cast" && e.age >= 0 && e.age < 0.35) {
        const k = e.age / 0.35;
        p.glow(tip[0], tip[1], 4 + 10 * k, pal.glow, 0.8 * (1 - k));
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU, r = 2 + 9 * k;
          p.dot(tip[0] + Math.cos(a) * r, tip[1] + Math.sin(a) * r, pal.eye, 1 - k);
        }
      }
    }
    if (P.charge && blowOf(o.anim).style === "cast") p.glow(tip[0], tip[1], 2 + 4 * P.charge, pal.glow, 0.5 * P.charge);
    if (P.stars != null) {
      const [hx, hy] = ctx.Hf(0.6, -10);
      for (let i = 0; i < 3; i++) {
        const a = P.stars * 4 + (i * TAU) / 3;
        p.dot(hx + Math.cos(a) * 5, hy + Math.sin(a) * 1.6, pal.eye, 0.9);
      }
    }
    S.fx?.(p, ctx);
  }

  const fx = beastFx({ name: S.name, desc: S.desc, tags: ["critter", "monster", "humanoid", "loop", ...(S.tags ?? [])], size: [GW, GH], origin: [-GX, -GY], duration: REEL.REEL_LEN, options: { palette: Object.keys(S.palettes)[0], seed: 1 } }, draw);
  return { PALETTES: S.palettes, ACTIONS, REEL: REEL.REEL, REEL_LEN: REEL.REEL_LEN, reelAt: REEL.reelAt, poseOf, draw, fx, gaitFor, groundSpeed, grid: [GX, GY, GW, GH] };
}

import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, turn, tufts, puff } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed, bipedRig } from "./rig.js";

const R = (...c) => c.map(hex);
const GOB = (skin, skinD, eye, glow) => ({
  skin: R(...skin), skinD: R(...skinD),
  cloth: R("#0a0806", "#18120c", "#281e14", "#3a2c1c", "#4e3c26", "#665032", "#806642"),
  leather: R("#080504", "#140c08", "#22140c", "#321e12", "#442a18", "#5a3820", "#74492a"),
  metal: R("#0c0a0c", "#1e1a1c", "#3a2c26", "#5a4030", "#7e5a3c", "#a88060", "#d0b090"),
  iron: R("#060608", "#101014", "#1c1e24", "#2c3038", "#40464e", "#5c626a", "#868c92"),
  wood: R("#0a0604", "#1a0e08", "#2c1a0e", "#422814", "#5c3a1c", "#7a5028", "#9c6c38"),
  hair: R("#050304", "#0c0808", "#141010", "#1e1816", "#28201c", "#342a24", "#44382e"),
  eye: hex(eye), glow: hex(glow), glowK: 0.4, tooth: hex("#e8dcb8"), mouth: hex("#1a0608"), pupil: hex("#140a04"),
  rim: hex("#c8d8a0"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000"),
});
export const PALETTES = {
  goblin: {
    forest: GOB(["#0a0e08", "#16200e", "#243414", "#38501c", "#527026", "#7a9a36", "#acc85a"], ["#06080a", "#0e1410", "#182218", "#24321e", "#324426", "#445a30", "#5a7440"], "#ffd23a", "#ffb020"),
    cave: GOB(["#080a10", "#121824", "#1e2a38", "#2e4050", "#465a6a", "#6a8088", "#9cb0b0"], ["#06070c", "#0c1018", "#141c26", "#1e2a36", "#2a3846", "#3a4a58", "#4e6070"], "#ff6a3a", "#ff3010"),
    bog: GOB(["#0c0a06", "#1c180c", "#2e2814", "#423a1c", "#5a5026", "#787034", "#a09a50"], ["#080806", "#12120c", "#1c1c12", "#28281a", "#363622", "#46462c", "#5a5a3a"], "#d8ff60", "#a0e020"),
    ember: GOB(["#100606", "#200c0a", "#361410", "#521e14", "#74301a", "#9c4824", "#c86c34"], ["#0a0405", "#140808", "#200c0c", "#2e1210", "#3e1a14", "#52241a", "#683020"], "#ffe060", "#ff8a10"),
  },
  orc: {
    warband: GOB(["#0a0c06", "#161c0c", "#222e12", "#32421a", "#465a22", "#62782e", "#8a9e48"], ["#06080a", "#0c1210", "#141c16", "#1e2a1e", "#2a3826", "#384a30", "#4a603e"], "#ff5030", "#ff2010"),
    ash: GOB(["#0a0a0c", "#161618", "#242428", "#36363a", "#4c4c50", "#68686a", "#909090"], ["#060608", "#0e0e12", "#18181c", "#222228", "#2e2e36", "#3c3c46", "#4e4e5a"], "#ffb030", "#ff7010"),
    blood: GOB(["#0e0606", "#1c0c0c", "#2c1212", "#401a18", "#582420", "#76342a", "#9a4c3a"], ["#08040a", "#100810", "#1a0c16", "#26121e", "#341a28", "#442234", "#582e42"], "#ffe040", "#ffa010"),
    frost: GOB(["#070b16", "#121c2e", "#203048", "#344a66", "#526c8a", "#82a0bc", "#cce0f2"], ["#05080f", "#0b1220", "#152034", "#1f304a", "#2c4260", "#3e5878", "#58769a"], "#a8f8ff", "#6fd4f4"),
  },
};

const TORSO = [[-4.6, 1.4], [-5, -3], [-4.4, -8], [-4.8, -12.5], [-3.8, -16], [-1.6, -18.4], [1.6, -18.8], [4.6, -17.4], [6.2, -14], [6.4, -10], [6.6, -6], [5.6, -2], [3.6, 1.6], [0, 2.6]];
const KINDS = {
  goblin: {
    sx: 0.66, sy: 0.6, gut: 0, lean: 0.34, hunch: 1.6, hs: 1.0,
    rig: { hipY: 13.4, thigh: 7, shin: 6.8, ankle: 1.2, upper: 5.8, fore: 5.4 },
    limb: { thigh: [1.7, 1.3], shin: [1.2, 0.95], upper: [1.25, 0.95], fore: [0.95, 0.8], fist: 1.2, foot: 0.9 },
    home: { n: 2.2, f: -1.6 },
    gaits: { walk: { off: { n: 0, f: 0.5 }, duty: 0.58, L: 6, lift: { n: 2.2, f: 2.2 }, cad: 0.62 }, run: { off: { n: 0, f: 0.5 }, duty: 0.36, L: 12, lift: { n: 3.6, f: 3.6 }, cad: 0.36 } },
    runAt: 26,
    rest: { n: [2.4, 9.2], f: [-0.6, 9.6] },
    weapon: "knife", sig: "taunt",
  },
  orc: {
    sx: 1.6, sy: 1.04, gut: 1.8, lean: 0.12, hunch: 0.8, hs: 1.08,
    rig: { hipY: 27, thigh: 12.6, shin: 12.4, ankle: 1.8, upper: 10, fore: 9.6 },
    limb: { thigh: [4.9, 3.7], shin: [3.4, 2.7], upper: [3.9, 3.3], fore: [3.3, 2.9], fist: 2.9, foot: 1.6 },
    home: { n: 4.2, f: -3.6 },
    gaits: { walk: { off: { n: 0, f: 0.5 }, duty: 0.62, L: 10, lift: { n: 3, f: 3 }, cad: 1.1 }, run: { off: { n: 0, f: 0.5 }, duty: 0.4, L: 18, lift: { n: 5, f: 5 }, cad: 0.62 } },
    runAt: 34,
    rest: { n: [5.6, 7.4], f: [-1.6, 18] },
    weapon: "club", sig: "roar",
  },
};
for (const K of Object.values(KINDS)) {
  const { sx, sy } = K;
  K.RIG = bipedRig({ ...K.rig, hip: { n: [0.6 * sx, -0.4 * sy], f: [-0.8 * sx, -0.6 * sy] }, sh: { n: [1.2 * sx, -16 * sy], f: [-1.2 * sx, -16.3 * sy] }, hunch: [-9 * sy, 2.2 * sx] });
  K.torso = TORSO.map(([x, y]) => [x * sx + (x > 4 && y > -12 && y < -1 ? K.gut * Math.sin(((y + 12) / 11) * Math.PI) * 1.6 : 0), y * sy]);
  K.neck = [1.8 * sx, -18.2 * sy];
}

function base(K) {
  return {
    x: 0, y: 0, lean: K.lean, hunch: K.hunch, neck: -1.15, head: 0.06, jaw: 0.08, ear: 0, eye: "open", glow: 1,
    feet: { n: [K.home.n, 0], f: [K.home.f, 0] }, toe: { n: 0, f: 0 }, hand: { n: [...K.rest.n], f: [...K.rest.f] }, curl: { n: 1, f: 1 },
    weapon: K.weapon === "club" ? -2.0 : 0.9, events: [],
  };
}
const s2 = (K, x, y) => [x * (K.sx + K.sy) * 0.5, y * (K.sx + K.sy) * 0.5];

function act(K) {
  const g = K.gaits, H = K.home, big = K.weapon === "club", sc = (v) => v * (K.sx + K.sy) * 0.5;
  return {
    idle(P, st, t) {
      const D = 4.4, u = wrap(st, D);
      P.x = 0.4 * Math.sin((TAU * t) / 2.8);
      P.breath = Math.sin((TAU * t) / (big ? 2.2 : 1.4));
      P.y = sc(0.25) * (P.breath * 0.5 + 0.5);
      if (big) {
        P.head = 0.06 + 0.12 * jerk(u - 2.4, 4);
        P.jaw = 0.1 + 0.25 * jerk(u - 2.4, 6);
        P.hand.n = lerp2(K.rest.n, s2(K, 6.4, 4.6), bump(u, 3.0, 3.8));
        P.weapon = -2.0 + 0.35 * bump(u, 3.0, 3.8);
      } else {
        P.head = 0.06 + 0.25 * bump(u, 0.8, 1.6) - 0.3 * bump(u, 2.2, 3.0);
        P.ear = 0.5 * jerk(u - 1.8, 6) - 0.4 * jerk(u - 3.4, 6);
        P.jaw = 0.08 + 0.18 * bump(u, 3.6, 4.2);
      }
    },
    walk(P, st, t, o) {
      const { ph } = cycle(P, g.walk, H, t, o.speed, big ? (leg, { p }) => p < 0.15 && P.events.push({ k: "dust", x: H[leg] + g.walk.L / 2, y: 0, age: p * g.walk.cad, life: 0.4, size: 2.2, seed: leg.charCodeAt(0) + Math.floor(t / g.walk.cad) * 9, vx: -g.walk.L / (g.walk.duty * g.walk.cad) }) : null);
      P.y = sc(big ? 0.9 : 0.5) * Math.cos(2 * TAU * ph);
      P.lean = K.lean + 0.04;
      P.head = 0.06 + 0.05 * Math.sin(2 * TAU * ph);
      P.hand.n = [K.rest.n[0] + sc(2.4) * Math.sin(TAU * ph), K.rest.n[1]];
      P.hand.f = [K.rest.f[0] - sc(2.2) * Math.sin(TAU * ph), K.rest.f[1]];
      P.ear = 0.15 * Math.sin(2 * TAU * ph);
    },
    run(P, st, t, o) {
      const { ph } = cycle(P, g.run, H, t, o.speed, (leg, { p }) => p < 0.2 && P.events.push({ k: "dust", x: H[leg] + g.run.L / 2, y: 0, age: p * g.run.cad, life: 0.3, size: big ? 3 : 1.6, seed: leg.charCodeAt(0) + Math.floor(t / g.run.cad) * 7, vx: -g.run.L / (g.run.duty * g.run.cad) }));
      P.y = -sc(0.9) * Math.abs(Math.sin(2 * TAU * ph)) + sc(0.4);
      P.lean = K.lean + (big ? 0.3 : 0.25);
      P.head = 0.1;
      P.jaw = big ? 0.35 : 0.25;
      P.hand.n = [K.rest.n[0] + sc(4.5) * Math.sin(TAU * ph), K.rest.n[1] - sc(4) - sc(2) * Math.cos(TAU * ph)];
      P.hand.f = [K.rest.f[0] - sc(4.5) * Math.sin(TAU * ph), K.rest.f[1] - sc(4) + sc(2) * Math.cos(TAU * ph)];
      P.ear = -0.5;
    },
    wind(P, st, t, o) {
      const dur = o.dur ?? 0.8, u = clamp(st / dur), e = ease.outCubic(u), tr = smooth(0.6, 1, u);
      P.glow = 1 + 1.3 * e;
      P.jaw = lerp(0.08, big ? 0.6 : 0.4, e);
      if (big) {
        P.lean = lerp(K.lean, -0.12, e);
        P.head = lerp(0.06, -0.15, e);
        P.hand.n = lerp2(K.rest.n, s2(K, -1, -9), e);
        P.hand.f = lerp2(K.rest.f, s2(K, -2.4, -8.4), e);
        P.weapon = lerp(-2.0, -2.2, e);
      } else {
        P.y = sc(3) * e;
        P.lean = lerp(K.lean, 0.55, e);
        P.hand.n = lerp2(K.rest.n, s2(K, -4.5, 5), e);
        P.weapon = lerp(0.9, 0.2, e);
        P.hand.f = lerp2(K.rest.f, s2(K, 5, 4), e);
        P.ear = -0.6 * e;
      }
      P.x = -sc(1) * e + Math.sin(t * 50) * 0.3 * tr;
    },
    strike(P, st, t, o) {
      const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = sc(lerp(1, big ? 4 : 7, tr));
      if (big) {
        const k = st < T1 ? ease.inQuad(st / T1) : 1, r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st));
        P.x = lerp(lerp(-sc(1), X, k), 0, r);
        P.lean = lerp(lerp(-0.12, 0.55, k), K.lean, r);
        P.head = lerp(lerp(-0.15, 0.3, k), 0.06, r);
        P.hand.n = lerp2(lerp2(s2(K, -1, -9), s2(K, 9, 12), k), K.rest.n, r);
        P.hand.f = lerp2(lerp2(s2(K, -2.4, -8.4), s2(K, 7, 13), k), K.rest.f, r);
        P.weapon = lerp(lerp(-2.2, 0.9, k), -2.0, r);
        P.y = lerp(sc(1.6) * k, 0, r);
        P.jaw = lerp(0.6, 0.1, r);
        P.feet.n = [lerp(H.n + sc(5) * k, H.n, smooth(0.1, 0.7, r)), -sc(2) * bump(r, 0.1, 0.7)];
        if (st >= T1) P.events.push({ k: "slam", age: st - T1 });
      } else {
        const k = st < T1 ? ease.outQuad(st / T1) : 1, r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st));
        P.x = lerp(lerp(-sc(1), X, k), 0, r);
        P.y = lerp(lerp(sc(3), -sc(3) * Math.sin(Math.PI * Math.min(1, k * 1.2)), k), 0, r);
        P.lean = lerp(lerp(0.55, 0.45, k), K.lean, r);
        P.hand.n = lerp2(lerp2(s2(K, -4.5, 5), s2(K, 9, 6), k), K.rest.n, r);
        P.weapon = lerp(lerp(0.2, 0.05, k), 0.9, r);
        P.hand.f = lerp2(s2(K, 5, 4), K.rest.f, r);
        P.jaw = lerp(0.45, 0.08, r);
        P.feet.n = [lerp(H.n + sc(5) * k, H.n, smooth(0.1, 0.7, r)), -sc(2.5) * bump(st, 0.0, 0.2)];
        P.feet.f = [lerp(H.f + sc(3) * k, H.f, smooth(0.3, 0.9, r)), -sc(2) * bump(st, 0.03, 0.22)];
        P.slash = st;
      }
      P.glow = lerp(2.3, 1, smooth(T2, T3, st));
    },
    hurt(P, st) {
      const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 7);
      P.x = -sc(2.4) * imp;
      P.lean = K.lean - 0.3 * imp;
      P.head = 0.06 - 0.5 * imp;
      P.jaw = 0.08 + 0.45 * Math.max(0, imp);
      P.hand.n = [K.rest.n[0] - sc(3) * imp, K.rest.n[1] - sc(3) * Math.max(0, imp)];
      P.hand.f = [K.rest.f[0] - sc(3) * imp, K.rest.f[1] - sc(2) * Math.max(0, imp)];
      P.eye = st < 0.2 ? "shut" : "open";
      P.ear = -0.8 * Math.max(0, imp);
      P.feet.f = [H.f - sc(2.4) * smooth(0.06, 0.3, st), -sc(1.4) * bump(st, 0.06, 0.3)];
    },
    stun(P, st, t) {
      const w = Math.sin((TAU * t) / 1.8);
      Object.assign(P, { x: 0.8 * w, y: sc(1.2), lean: K.lean + 0.1 + 0.05 * w, head: 0.4 + 0.25 * w, neck: -0.95, jaw: 0.4, eye: "dizzy", glow: 0.5, ear: -0.4 });
      P.hand.n = [K.rest.n[0] + sc(1.5) * Math.sin((TAU * t) / 1.8 - 0.8), K.rest.n[1] + 0.5];
      P.hand.f = [K.rest.f[0] + sc(1.5) * Math.sin((TAU * t) / 1.8 - 1.2), K.rest.f[1] + 0.5];
      P.feet = { n: [H.n + sc(1.4), 0], f: [H.f - sc(1.4), 0] };
      P.stars = t;
    },
    die(P, st) {
      const r0 = (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 9)) * (1 - smooth(0.1, 0.25, st));
      const k = ease.inOutSine(smooth(0.1, 0.55, st)), f = ease.inQuad(smooth(0.55, 1.05, st));
      P.x = -sc(2) * r0 + sc(2) * f;
      P.y = K.rig.hipY * 0.48 * k + lerp(0, K.rig.hipY * 0.4, f);
      P.lean = K.lean - 0.2 * r0 + 0.2 * k + 1.1 * f;
      P.feet = { n: [lerp(H.n, -sc(6), k) - sc(12) * f, 0], f: [lerp(H.f, -sc(8.5), k) - sc(12) * f, 0] };
      P.toe = { n: 0.9 * k, f: 0.9 * k };
      P.head = 0.06 - 0.4 * r0 + 0.3 * k + 0.35 * f;
      P.neck = -1.15 + 0.3 * k + 0.6 * f;
      P.jaw = 0.4;
      P.hand.n = lerp2(K.rest.n, s2(K, 9, 14 - 4 * f), k);
      P.hand.f = lerp2(K.rest.f, s2(K, 7, 14 - 4 * f), k);
      P.eye = st > 0.9 ? "shut" : "dizzy";
      P.glow = 1 - k;
      P.ear = -0.9 * k;
      P.drop = smooth(0.15, 0.5, st);
      for (const [at, x, s] of [[0.55, sc(2), 2.2], [1.05, sc(12), big ? 4 : 2.6], [1.07, sc(2), big ? 3.4 : 2.2]]) P.events.push({ k: "dust", x, y: 0, age: st - at, life: 0.5, size: s, seed: Math.round(at * 97) + Math.round(x), vx: 0 });
    },
    taunt(P, st, t) {
      const D = 2.2, u = wrap(st, D), hop = Math.abs(Math.sin(u * TAU * 1.3)) * bump(u, 0, 1.5);
      P.y = -sc(3) * hop;
      P.feet = { n: [H.n, -sc(3) * hop], f: [H.f, -sc(3) * hop] };
      P.lean = 0.1;
      P.head = -0.35 + 0.08 * Math.sin(t * 30) * bump(u, 1.2, 2.2);
      P.jaw = 0.3 + 0.35 * Math.max(0, Math.sin(t * 24));
      P.hand.n = [sc(8) + sc(1.5) * Math.sin(t * 9), -sc(1) + sc(1) * Math.sin(t * 9)];
      P.weapon = -0.15;
      P.hand.f = [sc(2), sc(6)];
      P.ear = 0.6 * Math.sin(t * 18);
      P.eye = "squint";
    },
    roar(P, st, t) {
      const D = 2.4, u = wrap(st, D), up = smooth(0.1, 0.45, u) * (1 - smooth(1.9, 2.3, u)), beat = bump(u, 1.5, 1.62) + bump(u, 1.7, 1.82);
      P.lean = K.lean - 0.18 * up;
      P.head = 0.06 + 0.3 * up;
      P.neck = -1.15 + 0.45 * up;
      P.jaw = 0.1 + 0.85 * up * (1 - smooth(1.4, 1.5, u)) + 0.4 * beat;
      P.hand.n = lerp2(lerp2(K.rest.n, s2(K, 8, 2), up), s2(K, 3, 4), beat);
      P.hand.f = lerp2(lerp2(K.rest.f, s2(K, -7, 3), up), s2(K, 2, 4.5), beat);
      P.weapon = lerp(-2.0, -1.2, up);
      P.glow = 1 + 1.2 * up;
      P.shake = up * (1 - smooth(1.4, 1.5, u));
      P.x = Math.sin(t * 40) * 0.4 * P.shake;
      if (P.shake > 0.5) P.events.push({ k: "spit", age: wrap(t * 3, 1) });
      for (const at of [1.56, 1.76]) P.events.push({ k: "thump", age: u - at });
    },
  };
}
for (const K of Object.values(KINDS)) K.ACT = act(K);

const GW = 110, GH = 92, GX = -44, GY = -82;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
const saw = (v) => v - Math.floor(v) - 0.5;
const skinJag = (a) => (x, y) => a * saw((x * 0.6 + y * 0.5) / 2.4);
const place = (ax, ay, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return (x, y) => [ax + x * c - y * s, ay + x * s + y * c];
};

function paintLeg(K, L, pal) {
  const { H, K: Kn, A, toe } = L, r = K.limb, big = K.weapon === "club";
  F.begin().tube([H, Kn, A], [r.thigh[0], r.thigh[1], r.shin[1]]);
  F.bump(...lerp2(H, Kn, 0.4), r.thigh[0] * 1.2, r.thigh[0] * 0.8, r.thigh[0] * 0.4, Math.atan2(Kn[1] - H[1], Kn[0] - H[0])).bump(...lerp2(Kn, A, 0.3), r.shin[0], r.shin[0] * 0.8, r.shin[0] * 0.3);
  const fs = r.foot * (big ? 1 : 1.1), foot = [[-1.6, -0.4], [1.4, -0.9], [4.4, 0], [4.8, 1.3], [-1.6, 1.55]].map(([x, y]) => turn(x * fs * 1.15, y * fs, toe)).map(([x, y]) => [A[0] + x, A[1] + y]);
  F.poly(foot);
  F.paint({ R: big ? 2.4 : 1.2, far: L.far ? 1 : 0, jag: skinJag(0.03), mat: (x, y) => (big && y > A[1] - 4.5 ? pal.leather : L.far ? pal.skinD : pal.skin) });
  if (!big && toe < 0.4) for (const k of [3, 4]) F.set(Math.round(foot[k][0] - 0.4), Math.round(foot[k][1] - 0.4), pal.skinD[1]);
}

function paintArm(K, A, pal, P) {
  const { S, E, W } = A, r = K.limb, big = K.weapon === "club", u = [W[0] - E[0], W[1] - E[1]], L = Math.hypot(...u) || 1;
  F.begin().tube([S, E, W], [r.upper[0], r.upper[1], r.fore[1]]);
  F.bump(...lerp2(S, E, 0.4), r.upper[0] * 1.2, r.upper[0] * 0.8, r.upper[0] * 0.5, Math.atan2(E[1] - S[1], E[0] - S[0]));
  const fist = [W[0] + (u[0] / L) * r.fist * 0.7, W[1] + (u[1] / L) * r.fist * 0.7];
  F.ellipse(fist[0], fist[1], r.fist, r.fist * 0.85);
  const fe = [E[0] - W[0], E[1] - W[1]], fl = fe[0] * fe[0] + fe[1] * fe[1];
  F.paint({ R: big ? 2.2 : 1.1, far: A.far ? 1 : 0, jag: skinJag(0.03), mat: (x, y) => (big && ((x - W[0]) * fe[0] + (y - W[1]) * fe[1]) / fl > 0.1 && ((x - W[0]) * fe[0] + (y - W[1]) * fe[1]) / fl < 0.55 ? pal.leather : A.far ? pal.skinD : pal.skin) });
  if (big && !A.far) {
    const a = Math.atan2(E[1] - S[1], E[0] - S[0]);
    F.begin().ellipse(S[0] + Math.cos(a) * 1.2, S[1] + Math.sin(a) * 1.2 - 1.4, 5, 3.6, a - Math.PI / 2 + 0.3).bump(S[0], S[1] - 2, 2.4, 1.6, 0.8);
    F.paint({ R: 2, mat: () => pal.iron, slope: 1.3 });
    for (const k of [-0.8, 0, 0.8]) F.set(Math.round(S[0] + Math.cos(a - Math.PI / 2 + k) * 3.8), Math.round(S[1] - 1.4 + Math.sin(a - Math.PI / 2 + k) * 2.6), pal.iron[6]);
  }
  return fist;
}

function paintWeapon(K, at, a, pal) {
  const X = place(at[0], at[1], a);
  if (K.weapon === "club") {
    F.begin().tube([X(-2.5, 0), X(4, 0), X(13, 0)], [1.3, 1.6, 2.9]).ellipse(...X(13.4, 0), 2.9, 2.6, a).bump(...X(11, -1), 3, 1.6, 0.9, a);
    F.paint({ R: 1.8, mat: () => pal.wood, jag: skinJag(0.05) });
    for (const [x, y] of [[9, -2.6], [12, -3.2], [14.6, -2.2], [10.6, 2.8], [13.8, 2.6], [16.2, 0.2]]) F.set(...X(x, y + Math.sign(y) * 0.8).map(Math.round), pal.iron[5]), F.set(...X(x, y).map(Math.round), pal.iron[3]);
    return X(15.6, 0);
  }
  F.begin().tube([X(-1.6, 0), X(1, 0)], [0.6, 0.6]).paint({ R: 0.6, mat: () => pal.cloth });
  F.begin().poly([X(1.2, -0.8), X(6.4, -0.6), X(7.6, 0.2), X(1.2, 0.8)]).paint({ R: 0.8, mat: () => pal.metal, slope: 1.4 });
  F.shift(...X(4, -0.5), 2);
  return X(7.4, 0);
}

function paintTorso(K, P, T, from, pal) {
  const big = K.weapon === "club";
  F.begin().poly(K.torso.map(([x, y]) => T(x, y)));
  const kilt = big ? [[-5.4, -1], [6.8, -1], [7.4, 7.5], [3, 6.2], [0, 8.4], [-3, 6.4], [-6, 7.2]] : [[-3.2, -0.6], [4.2, -0.6], [3.6, 5.2], [1.4, 4.2], [0, 6.2], [-1.6, 4.4], [-3.4, 5]];
  F.poly(kilt.map(([x, y]) => T(x * (big ? 1 : 1), y)));
  F.bump(...T(2.6 * K.sx, -13 * K.sy), 3.4 * K.sx, 2.6 * K.sy, big ? 1.2 : 0.5).bump(...T(-2 * K.sx, -13 * K.sy), 3 * K.sx, 3.4 * K.sy, 0.6).bump(...T(4 * K.sx, -6 * K.sy), 3 * K.sx, 3 * K.sy, big ? 0.9 : 0.4);
  F.paint({
    R: big ? 5 : 2.6,
    jag: skinJag(0.04),
    mat: (x, y) => {
      const [tx, ty] = from(x, y), uy = ty / K.sy, ux = tx / K.sx;
      if (uy > -0.6) return big ? pal.leather : pal.cloth;
      if (uy > -2.6) return pal.leather;
      if (big && Math.abs(uy - (-17 + 1.25 * (ux + 3))) < 1.0 && ux > -4 && uy < -4) return pal.leather;
      return pal.skin;
    },
  });
  if (big) for (const k of [0.2, 0.5, 0.8]) F.set(...T(lerp(-3, 4.5, k) * K.sx, lerp(-17, -8, k) * K.sy).map(Math.round), pal.iron[5]);
}

function paintHead(K, P, NB, pal, t) {
  const big = K.weapon === "club", hs = K.hs, HJ = [NB[0] + Math.cos(P.neck) * 2.4 * hs, NB[1] + Math.sin(P.neck) * 2.4 * hs], hb = P.head;
  const Hf = (x, y) => {
    const [rx, ry] = turn(x * hs, y * hs, hb);
    return [HJ[0] + rx, HJ[1] + ry];
  };
  const Hinv = (x, y) => turn(x - HJ[0], y - HJ[1], -hb).map((v) => v / hs);
  const cell = (x, y) => Hf(x, y).map(Math.round);
  F.begin().tube([NB, Hf(0.4, -0.6)], [big ? 3.6 : 1.4, big ? 3.2 : 1.2]).paint({ R: big ? 2.2 : 1, mat: () => pal.skinD });
  const ear = (far) => {
    const e = P.ear * (far ? 0.8 : 1), pts = big ? [[-0.6, -4.6], [1.0, -3], [-2.4, -6.8]] : [[-0.8, -5.2], [0.6, -2.6], [-8.6 + Math.sin(e) * 2, -8.6 - e * 3]];
    F.begin().poly(pts.map(([x, y]) => Hf(x + (far ? 0.8 : 0), y - (far ? 0.4 : 0))));
    F.paint({ R: 1.2, far: far ? 1 : 0, mat: () => pal.skin });
    if (!far && !big) for (let k = 0.2; k <= 0.7; k += 0.16) F.shift(...Hf(lerp(-0.2, pts[2][0], k), lerp(-4, pts[2][1], k) + 0.5), 2);
  };
  ear(true);
  const ja = P.jaw * 0.6, jaw = (big ? [[0, 0.2], [5.8, -0.6], [6.2, 0.8], [5.6, 2.4], [1.4, 2.6], [-0.6, 1.2]] : [[0.4, 0], [5.4, -0.4], [5.2, 1.0], [3.8, 2.0], [0.8, 1.6]]).map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 0.8, y - 0.8]);
  if (P.jaw > 0.12) {
    F.begin().poly([[1.4, -1.4], [6, -1.6], jaw[1], [1.4, 0.4]].map(([x, y]) => Hf(x, y)));
    const [x0, y0, x1, y1] = F.box;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
  }
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: big ? 1.8 : 1, mat: () => pal.skin });
  F.begin().ellipse(...Hf(0.6, -4.6), 4.6 * hs * (big ? 0.92 : 1), 4.4 * hs * (big ? 0.95 : 1), hb);
  const face = big ? [[1.6, -6.4], [4.8, -5.6], [5.6, -4.6], [6.4, -3.4], [6.2, -2.2], [5.6, -1.4], [1.0, -1.0]] : [[1.4, -6.6], [4.6, -6.0], [5.6, -4.6], [8.6, -3.4], [9.2, -2.4], [7.6, -1.8], [6.4, -1.2], [5.2, -0.6], [1.0, -0.4]];
  F.poly(face.map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4.2, -5.6), 2.2, 0.9, big ? 1.4 : 0.8, hb).bump(...Hf(3.2, -2.2), 1.8, 1.2, 0.5, hb);
  F.paint({ R: big ? 2.8 : 2.4, jag: skinJag(0.03), mat: (x, y) => (big && Hinv(x, y)[1] < -7.4 && Hinv(x, y)[0] < 0.6 ? pal.hair : pal.skin) });
  if (big) {
    F.begin().tube([Hf(-0.6, -8.4), Hf(-2.8, -10.6), Hf(-4.8, -9.6)], [1.2, 1.1, 0.6]).paint({ R: 1, mat: () => pal.hair });
    F.set(...cell(-1.3, -9.3), pal.leather[4]);
  }
  ear(false);
  const [ex, ey] = cell(big ? 3.8 : 3.6, big ? -4.0 : -4.4);
  F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2), F.shift(ex + 1, ey - 1 + (big ? 0 : 1), 2);
  if (P.eye === "shut") F.set(ex, ey, pal.skin[1]), F.set(ex + 1, ey, pal.skin[1]);
  else if (P.eye === "dizzy") F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.pupil), F.set(ex, ey + 1, pal.skin[2]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, P.eye === "squint" ? pal.skin[1] : pal.pupil), big || F.set(ex - 1, ey, pal.eye);
  F.set(...cell(big ? 5.6 : 7.4, big ? -2.6 : -2.2), pal.skinD[1]);
  if (big) {
    for (const [x, y] of [[4.8, -0.6], [2.4, -0.4]]) {
      const tj = turn(x - 0.8, y + 0.8, ja);
      const [bx, by] = Hf(tj[0] + 0.8, tj[1] - 0.8);
      F.set(Math.round(bx), Math.round(by), pal.tooth), F.set(Math.round(bx), Math.round(by) - 1, pal.tooth);
      if (x > 4) F.set(Math.round(bx), Math.round(by) - 2, pal.tooth);
    }
  } else {
    for (let x = 1.6; x <= 5.2; x += 0.7) F.set(...cell(x, -0.5 + (x - 1.6) * -0.08), Math.round(x * 1.43) % 2 ? pal.tooth : pal.mouth);
    F.set(...cell(1.2, -0.9), pal.skinD[1]);
  }
  return { eye: [ex, ey], mouth: Hf(big ? 6.4 : 5.6, -0.4), Hf };
}

export function drawKind(kind, p, o, t) {
  const K = KINDS[kind], pals = PALETTES[kind], big = kind === "orc";
  const pal = typeof o.palette === "object" && o.palette?.skin ? o.palette : pals[o.palette] ?? Object.values(pals)[0];
  const { state, P } = poseOf(kind, o, t), { to: T, from } = K.RIG.frame(P);
  F.clear();
  const arms = { f: K.RIG.armOf(P, T, "f"), n: K.RIG.armOf(P, T, "n") }, legs = { f: K.RIG.legOf(P, T, "f"), n: K.RIG.legOf(P, T, "n") };
  paintArm(K, arms.f, pal, P);
  paintLeg(K, legs.f, pal);
  paintTorso(K, P, T, from, pal);
  paintLeg(K, legs.n, pal);
  const head = paintHead(K, P, T(...K.neck), pal, t);
  const fist = paintArm(K, arms.n, pal, P);
  const tip = paintWeapon(K, fist, P.weapon, pal);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.25 });
  const air = clamp(-P.y / 8);
  if (o.shadow !== false) softShadow(p, P.x + (state === "die" ? 4 : 1), 0.5, (big ? 15 : 8) * (state === "die" ? 1.6 : 1) * (1 - air * 0.3), 2.2, pal.shade, 0.42 * (1 - air * 0.5));
  if (o.flash) {
    G.recolor(() => hex("#ffffff"));
    G.draw(p);
    return;
  }
  G.draw(p);
  if (P.eye !== "shut") p.glow(head.eye[0] + 0.5, head.eye[1], 2 + P.glow, pal.glow, pal.glowK * Math.min(1.4, P.glow) * 0.6);
  if (P.slash != null && P.slash > 0.02 && P.slash < 0.18) {
    const k = (P.slash - 0.02) / 0.16;
    for (let i = 0; i < 4; i++) p.dot(tip[0] - 2 - i * 1.6, tip[1] + i * 0.4, pal.tooth, (1 - k) * (1 - i / 4));
  }
  for (const e of P.events) {
    if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
    if (e.k === "slam" && e.age < 0.6) {
      const k = e.age / 0.6, cx = Math.round(tip[0]);
      for (const s of [-1, 1]) puff(p, cx + s * (3 + 12 * ease.outCubic(k)), 0, e.age, 0.6, 61 + s, 4, pal.dust, 0);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (rand(9, i) - 0.5) * 2.2, sp = 20 + rand(10, i) * 24, y = -1 + Math.sin(a) * sp * e.age + 90 * e.age * e.age;
        if (y < 0) p.dot(cx + Math.cos(a) * sp * e.age, y, pal.dust[1 + (i % 3)], 1);
      }
      if (k < 0.8) for (let i = -4; i <= 4; i++) p.dot(cx + i * 1.4, -0.5 + (i % 2) * 0.5, pal.dust[0], 0.8 * (1 - k));
    }
    if (e.k === "thump" && e.age >= 0 && e.age < 0.3) {
      const [cx, cy] = T(4 * K.sx, -13 * K.sy);
      for (let i = 0; i < 6; i++) p.dot(cx + 3 + i * 0.7 + e.age * 20, cy - 2 + (i - 3) * 1.4, pal.dust[3], 1 - e.age / 0.3);
    }
    if (e.k === "spit")
      for (let i = 0; i < 3; i++) {
        const k = wrap(e.age + i / 3, 1), [mx, my] = head.mouth;
        p.dot(mx + 2 + k * 10, my + (i - 1) * 2 + k * k * 8, pal.tooth, (1 - k) * 0.8);
      }
  }
  if (P.stars != null)
    for (let i = 0; i < 3; i++) {
      const a = P.stars * 4 + (i * TAU) / 3, [hx, hy] = head.Hf(0.6, -10);
      p.dot(hx + Math.cos(a) * 5, hy + Math.sin(a) * 1.6, pal.eye, 0.9);
    }
}

const REELS = {
  goblin: makeReel([["idle", 4.4], ["walk", 1.9], ["run", 1.45], ["taunt", 2.2], ["wind", 0.7], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  orc: makeReel([["idle", 4.4], ["walk", 2.2], ["run", 1.9], ["roar", 2.4], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
};
export const ACTIONS = {
  goblin: { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.3 }, taunt: { loop: true } },
  orc: { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.3 }, roar: { loop: true } },
};
export const reelAt = (kind, t) => REELS[kind].reelAt(t);
export const REEL_LEN = { goblin: REELS.goblin.REEL_LEN, orc: REELS.orc.REEL_LEN };
export const gaitFor = (kind, speed) => (speed < KINDS[kind].runAt ? "walk" : "run");
export const groundSpeed = (kind, state, speed = null) => gaitSpeed(KINDS[kind].gaits[state], speed);
export function poseOf(kind, o, t) {
  const K = KINDS[kind];
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = REELS[kind].reelAt(t);
  if (state === "move") state = gaitFor(kind, o.speed ?? 12);
  if (!K.ACT[state]) state = "idle";
  const P = base(K);
  K.ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P, st };
}

export const goblinFx = beastFx(
  {
    name: "Goblin",
    desc: "A goblin in every action: shifty, sneaking, scampering, crouched to spring, a leaping stab, hurt, dazed, dead, and capering to jeer at you.",
    tags: ["critter", "monster", "goblin", "humanoid", "loop"],
    size: [110, 92],
    origin: [44, 82],
    duration: REELS.goblin.REEL_LEN,
    options: { palette: "forest", seed: 1 },
  },
  (p, o, t) => drawKind("goblin", p, o, t),
);
export const orcFx = beastFx(
  {
    name: "Orc",
    desc: "An orc in every action: heavy breathing, a stamping walk, a charge, the club raised and brought down so the ground jumps, hurt, dazed, dead, and roaring with its chest beaten.",
    tags: ["critter", "monster", "orc", "humanoid", "loop"],
    size: [110, 92],
    origin: [44, 82],
    duration: REELS.orc.REEL_LEN,
    options: { palette: "warband", seed: 1 },
  },
  (p, o, t) => drawKind("orc", p, o, t),
);

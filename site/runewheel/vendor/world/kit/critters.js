import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, turn, tufts, puff, spline } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx } from "./rig.js";
import * as SLIME from "../pixelfx/fx/critters/slime.js";

const R = (...c) => c.map(hex);
const place = (ax, ay, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return (x, y) => [ax + x * c - y * s, ay + x * s + y * c];
};
const DUST = R("#2c2620", "#4a4036", "#76685a", "#a49480");
const imp = (st) => (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 7));
const blow = (st) => ({ k: st < 0.09 ? ease.outQuad(st / 0.09) : 1, r: st < 0.26 ? 0 : ease.inOutSine(smooth(0.26, 0.75, st)) });
const fall = (st, ground, t0 = 0.15) => {
  const u = clamp((st - t0) / 0.45);
  return ground * (u < 1 ? u * u : 1) - (u >= 1 ? 2 * Math.abs(Math.sin((st - t0 - 0.45) * 12)) * Math.exp(-(st - t0 - 0.45) * 7) : 0);
};

export function makeCritter(S) {
  const [GX, GY, GW, GH0] = S.grid, GH = GH0 + (S.fly ? 50 : 0), G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
  const REEL = makeReel(S.reel ?? [["idle", 3], ["move", 2], ["wind", 0.8], ["strike", 0.85], ["idle", 0.6], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2]]);
  const ACTIONS = { idle: { loop: true }, move: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.2 } };
  function poseOf(o, t) {
    let state = o.state, st = o.st ?? 0, dur = o.dur;
    if (state == null) [state, st, dur] = REEL.reelAt(t);
    if (!S.act[state]) state = state === "walk" || state === "run" ? "move" : "idle";
    const P = { x: 0, y: 0, a: 0, glow: 1, eye: "open", events: [], ...S.base() };
    S.act[state](P, st, t, { ...o, dur: dur ?? o.dur ?? 0.8 });
    return { state, P, st };
  }
  function draw(p, o, t) {
    const pal = typeof o.palette === "object" && !Array.isArray(o.palette) && o.palette ? o.palette : S.palettes[o.palette] ?? Object.values(S.palettes)[0];
    const { state, P, st } = poseOf(o, t), ground = o.ground ?? (S.fly ? 24 : 0);
    if (state === "die" && S.fly) P.y += fall(st, ground, S.fallAt ?? 0.15);
    F.clear();
    const ctx = { F, P, pal, t, o, state, st };
    S.draw(ctx);
    F.contact();
    F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3, alpha: S.alpha ?? 1 });
    if (!S.fly && o.shadow !== false) softShadow(p, P.x, 0.5, S.shadow ?? 7, 1.8, hex("#000000"), 0.4);
    if (o.flash) {
      G.recolor(() => hex("#ffffff"));
      G.draw(p);
      return;
    }
    G.draw(p);
    S.fx?.(p, ctx);
    for (const e of P.events) if (e.k === "dust") puff(p, e.x, e.y + (S.fly ? ground : 0), e.age, e.life, e.seed, e.size, pal.dust ?? DUST, e.vx ?? 0);
  }
  const fx = beastFx({ name: S.name, desc: S.desc, tags: ["critter", "loop", ...(S.tags ?? [])], size: [GW, GH], origin: [-GX, -GY], duration: REEL.REEL_LEN, options: { palette: Object.keys(S.palettes)[0], seed: 1 } }, draw);
  return { PALETTES: S.palettes, ACTIONS, REEL: REEL.REEL, REEL_LEN: REEL.REEL_LEN, reelAt: REEL.reelAt, poseOf, draw, fx, grid: [GX, GY, GW, GH] };
}

const SD = SLIME.meta.duration;
function slimeTime(o, t) {
  let state = o.state, st = o.st ?? 0;
  if (state == null) {
    const r = slime.reelAt(t);
    [state, st] = r;
  }
  switch (state) {
    case "wind": return 0.5 + 0.34 * clamp(st / (o.dur ?? 0.8));
    case "strike": return st < 0.6 ? 0.84 + st : 1.44 + Math.min(0.5, st - 0.6);
    case "hurt": return 1.46 + st * 0.8;
    case "stun": return 0.08 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3));
    case "die": return 1.44 + Math.min(0.05, st * 0.2);
    case "idle": return 0.04 + wrap(t * 0.35, 0.4);
    default: return wrap(t, SD);
  }
}
const SLIME_PALS = { green: null, magma: ["#1a0604", "#4a1208", "#8a2a0c", "#d0501a", "#ff8a2a", "#ffc860", "#fff4c0"], frost: ["#06121e", "#0c2a44", "#14507a", "#2a86b8", "#5ac0e8", "#b0ecff", "#f4feff"] };
function slimeDraw(p, o, t, M = SLIME) {
  const pal = Array.isArray(o.palette) ? o.palette : SLIME_PALS[o.palette] ?? M.meta.options.palette;
  const so = { ...M.meta.options, palette: pal ?? M.meta.options.palette, seed: 1, hop: o.state === "strike" ? 30 : o.state === "move" ? 16 : 10 };
  const time = slimeTime(o, t);
  if (o.flash) {
    const W = hex("#ffffff");
    SLIME.draw(p, time, { ...so, palette: [W, W, W, W, W, W, W].map((c) => "#ffffff") });
    return;
  }
  if (o.shadow !== false) softShadow(p, 0, 0.5, 9, 2, hex("#000000"), 0.35);
  M.drawBack?.(p, time, so);
  M.draw(p, time, so);
}
const SLIME_REEL = makeReel([["idle", 2.4], ["move", 3.6], ["wind", 0.8], ["strike", 1.1], ["idle", 0.6], ["hurt", 0.6], ["stun", 1.8], ["die", 1.6]]);
export const slime = {
  PALETTES: Object.fromEntries(Object.keys(SLIME_PALS).map((k) => [k, k])), ACTIONS: { idle: { loop: true }, move: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1 } },
  ...SLIME_REEL, grid: [-30, -64, 60],
  fx: beastFx({ name: "Slime", desc: "pixelfx's slime, driven by state: hopping, squashing down to spring, leaping and splatting, struck flat, quivering, melted.", tags: ["critter", "slime", "loop"], size: SLIME.meta.size, origin: SLIME.meta.origin, duration: SLIME_REEL.REEL_LEN, options: { palette: "green", seed: 1 } }, slimeDraw),
};

export function slimeLike(M, name, desc) {
  return beastFx({ name, desc, tags: ["critter", "slime", "loop"], size: M.meta.size ?? SLIME.meta.size, origin: M.meta.origin ?? SLIME.meta.origin, duration: SLIME_REEL.REEL_LEN, options: { seed: 1 } }, (p, o, t) => slimeDraw(p, o, t, M));
}

export const toad = makeCritter({
  name: "Toad", desc: "A warted toad, squat and heavy-lidded: its throat working, hopping, crouching with its throat swelling, leaping with its tongue out, flipped belly-up dead.",
  grid: [-28, -36, 74, 40], shadow: 10,
  palettes: {
    toad: { skin: R("#08080a", "#141a10", "#223016", "#34481c", "#4a6224", "#68802e", "#8ea446"), belly: R("#1a1408", "#3a3012", "#62521c", "#8e7a2a", "#b8a040", "#dcc860", "#f4e48a"), eye: hex("#ffcc30"), mouth: hex("#2a0a0c"), tongue: R("#3a0a10", "#6a1420", "#a02a36", "#d0505a"), rim: hex("#c8d890"), dust: DUST },
    reef: { skin: R("#06161a", "#0e3a40", "#145e66", "#1f8a8a", "#3cb4a8", "#8ae0c8", "#e0fff4"), belly: R("#2a180c", "#4a2e18", "#7a5030", "#a8764a", "#c8946a", "#e8b890", "#f8dcc0"), eye: hex("#ff8a40"), mouth: hex("#2a0a0c"), tongue: R("#3a0a10", "#6a1420", "#a02a36", "#d0505a"), rim: hex("#8ae0c8"), dust: DUST },
  },
  base: () => ({ crouch: 0, leap: 0, throat: 0, tongue: 0, flip: 0, legs: 0 }),
  act: {
    idle(P, st, t) {
      P.throat = 0.5 + 0.5 * Math.sin(t * 7);
      P.eye = wrap(st, 3) > 2.8 ? "shut" : "open";
    },
    move(P, st, t) {
      const u = wrap(t / 0.55, 1), air = bump(u, 0.15, 0.85);
      P.y = -6 * air;
      P.legs = air;
      P.crouch = u < 0.15 ? 1 - u / 0.15 : u > 0.85 ? (u - 0.85) / 0.15 : 0;
      P.a = -0.25 * Math.sin(Math.PI * clamp((u - 0.15) / 0.7));
      if (u > 0.85) P.events.push({ k: "dust", x: 2, y: 0, age: (u - 0.85) * 0.55, life: 0.35, size: 1.6, seed: Math.floor(t / 0.55) });
    },
    wind(P, st, t, o) {
      const u = clamp(st / o.dur);
      P.crouch = ease.outCubic(u);
      P.throat = 1 + 0.6 * u + 0.2 * Math.sin(t * 30) * smooth(0.6, 1, u);
      P.x = -1.5 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.x = lerp(lerp(-1.5, 6, k), 0, r);
      P.y = -5 * Math.sin(Math.PI * Math.min(1, k + r * 0.5)) * (1 - r);
      P.legs = k * (1 - r);
      P.tongue = st < 0.09 ? k : 1 - smooth(0.12, 0.3, st);
      P.a = -0.15 * k * (1 - r);
    },
    hurt(P, st) {
      const i = imp(st);
      P.x = -2.4 * i;
      P.crouch = 0.6 * Math.max(0, i);
      P.eye = st < 0.2 ? "shut" : "open";
    },
    stun(P, st, t) {
      P.crouch = 0.4;
      P.a = 0.08 * Math.sin(t * 3);
      P.eye = "dizzy";
      P.throat = 0.2;
    },
    die(P, st) {
      P.flip = ease.inOutSine(smooth(0.1, 0.5, st));
      P.y = -3 * bump(st, 0.1, 0.5);
      P.legs = jerk(st - 0.9, 6) * 0.8;
      P.eye = "shut";
    },
  },
  draw({ F, P, pal, t }) {
    const sy = 1 - 2 * P.flip, c = 1 - 0.25 * P.crouch, Z = 1.35, X = (x, y) => {
      const [rx, ry] = turn(x * Z, y * sy * c * Z, P.a);
      return [P.x + rx, P.y + ry - (P.flip ? 3 * P.flip : 0)];
    };
    const hind = (far) => {
      const ext = P.legs, hip = X(-5 + (far ? 1 : 0), -4), knee = X(-2 - 6 * ext, -3 + 4 * ext), foot = X(-7 - 4 * ext, -0.6 + 2 * ext);
      F.begin().tube([hip, knee, foot], [3.4, 2.1, 1.3]).ellipse(...X(-8 - 5 * ext, -0.4 + 2 * ext), 2.6, 1.2).paint({ R: 1.2, far: far ? 1 : 0, mat: () => pal.skin });
    };
    hind(true);
    F.begin().ellipse(...X(-1, -5), 7.4 * 1.35, 4.8 * 1.35 * c, P.a).ellipse(...X(4.6, -5.6), 4.2 * 1.35, 3.4 * 1.35, P.a);
    const by = X(0, -3.2)[1];
    F.bump(...X(-1, -7), 5, 2.4, 0.8).paint({ R: 2.4, mat: (x, y) => ((sy > 0) === (y > by) ? pal.belly : pal.skin), jag: (x, y) => 0.04 * (((x + y * 0.4) * 0.7) % 1) });
    F.begin().ellipse(...X(5.2, -2.8 + P.throat * 0.3), (2.4 + P.throat * 0.9) * 1.35, (1.4 + P.throat * 0.9) * 1.35, P.a).paint({ R: 1.4, mat: () => pal.belly });
    hind(false);
    F.begin().tube([X(3, -3), X(4.6, -1.4), X(6, -0.4)], [1.6, 1.2, 0.9]).paint({ R: 0.9, mat: () => pal.skin });
    for (const [x, y] of [[-4, -8], [-1, -9.2], [2, -8.6], [-6, -6], [0, -7]]) F.shift(...X(x, y), -1), F.shift(...X(x + 0.8, y + 0.6), 1);
    const [ex, ey] = X(5.4, -8.2).map(Math.round);
    F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2), F.shift(ex + 1, ey - 1, 2);
    if (P.eye === "shut") F.set(ex, ey, pal.skin[1]), F.set(ex + 1, ey, pal.skin[1]);
    else F.set(ex, ey, P.eye === "dizzy" ? pal.skin[4] : pal.eye), F.set(ex + 1, ey, pal.mouth);
    for (let x = 3; x <= 8.4; x += 0.9) F.set(...X(x, -4.4 + (x - 3) * 0.05).map(Math.round), pal.mouth);
    if (P.tongue > 0.05) {
      const a = X(8.6, -4.4), b = X(8.6 + 13 * P.tongue, -5 + 1.5 * P.tongue);
      F.begin().tube([a, b], [0.6, 0.9]).ellipse(b[0], b[1], 1.3, 1.1).paint({ R: 0.8, mat: () => pal.tongue.concat(pal.tongue.slice(-3)) });
    }
  },
  fx(p, { P, pal }) {
    if (P.eye !== "shut") p.glow(P.x + 7.4, P.y - 11.2, 2.5, pal.eye, 0.25);
  },
});

export const snake = makeCritter({
  name: "Rock Snake", desc: "A snake scaled in grey stone: its head swaying and its tongue flicking, slithering, coiling back with its head raised and its mouth open, striking, limp and stunned, dead and laid out straight.",
  grid: [-34, -44, 70, 48], shadow: 12,
  palettes: {
    rock: { skin: R("#08080a", "#16161a", "#24262a", "#36383c", "#4c4e52", "#686a6c", "#8e8e8c"), band: R("#060606", "#0e0e10", "#18181a", "#222226", "#2e2e32", "#3c3c40", "#4c4c50"), belly: R("#1a1610", "#342c20", "#544834", "#78684c", "#9e8c68", "#c4b08a", "#e6d6b2"), eye: hex("#ffb030"), mouth: hex("#2a0a0c"), fang: hex("#efe8d6"), tongue: hex("#c03040"), rim: hex("#c8c0b0"), dust: DUST },
    jade: { skin: R("#03100c", "#062018", "#0a3428", "#10503c", "#187052", "#2a9a70", "#5ccc9a"), band: R("#020806", "#04100c", "#081a14", "#0c261c", "#103426", "#164632", "#1e5a42"), belly: R("#1a1206", "#3a2a0e", "#5e4616", "#8a6a22", "#b08a34", "#d8b458", "#f0d878"), eye: hex("#ffe14a"), mouth: hex("#1a0606"), fang: hex("#f4f0e0"), tongue: hex("#e03050"), rim: hex("#9af0c8"), dust: DUST },
    jadeking: { skin: R("#021410", "#052820", "#084032", "#0e5e48", "#168262", "#2cb084", "#7ae8b8"), band: R("#010806", "#03120c", "#061e16", "#0a2c20", "#0e3c2c", "#14503a", "#1c684c"), belly: R("#1a1206", "#3a2a0e", "#5e4616", "#8a6a22", "#b08a34", "#d8b458", "#f0d878"), gold: R("#2a1a04", "#5a3a08", "#9a6a10", "#d09a20", "#ffd040", "#fff09a", "#ffffff"), gem: hex("#ff2a3a"), eye: hex("#ff3a3a"), mouth: hex("#1a0606"), fang: hex("#f4f0e0"), tongue: hex("#e03050"), rim: hex("#c8ffe4"), dust: DUST, hood: true },
  },
  base: () => ({ lift: 4, reach: 0, open: 0, wave: 0, sway: 0, coil: 0, limp: 0 }),
  act: {
    idle(P, st, t) {
      P.sway = Math.sin(t * 1.6);
      P.flick = Math.sin(t * 9) > 0.6 && wrap(t, 2.5) < 0.8 ? 1 : 0;
      P.wave = Math.sin(t * 0.8) * 0.3;
    },
    move(P, st, t) {
      P.wave = t * 6;
      P.slither = 1;
      P.lift = 3;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.coil = u;
      P.lift = 4 + 7 * u;
      P.reach = -4 * u;
      P.open = u;
      P.sway = 0.3 * Math.sin(t * 20) * smooth(0.6, 1, u);
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.reach = lerp(lerp(-4, 14, k), 0, r);
      P.lift = lerp(lerp(11, 3, k), 4, r);
      P.open = st < 0.09 ? 1 : 1 - smooth(0.09, 0.2, st);
      P.coil = (1 - k) * (1 - r) + r * 0;
    },
    hurt(P, st) {
      const i = imp(st);
      P.reach = -4 * i;
      P.lift = 4 + 3 * Math.max(0, i);
      P.eye = st < 0.2 ? "shut" : "open";
    },
    stun(P, st, t) {
      P.lift = 1.5;
      P.limp = 0.6;
      P.sway = Math.sin(t * 2.2) * 0.5;
      P.eye = "dizzy";
    },
    die(P, st, t) {
      P.lift = lerp(4, 0.4, ease.inQuad(smooth(0.1, 0.6, st)));
      P.limp = smooth(0.1, 0.8, st);
      P.wave = Math.sin(st * 30) * (1 - smooth(0.2, 0.9, st)) * 0.6;
      P.eye = "shut";
    },
  },
  draw({ F, P, pal, t }) {
    const pts = [], N = 16, len = 34, lift = P.lift + (pal.hood ? 9 * (1 - P.limp) : 0), rear = pal.hood ? 0.68 : 0.8;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = -len * 0.7 + u * len * (0.9 - P.coil * 0.35) + P.reach * u * u, amp = (P.slither ? 2.2 : 1.2) * (1 - P.limp * 0.8) * (0.4 + u * 0.6);
      const y = -1.6 - Math.sin(u * 9 - (P.wave ?? 0)) * amp * (P.slither ? 0.35 : 0.2) - (u > rear ? ((u - rear) / (1 - rear)) ** 1.4 * lift : 0);
      pts.push([x + Math.sin(u * 9 - P.wave) * (P.coil * 3) * (1 - u), y]);
    }
    const rs = pts.map((_, i) => (i < 3 ? 0.6 + i * 0.55 : i > N - 2 ? 2.4 : 2.2 + Math.sin((i / N) * Math.PI) * 0.9));
    if (pal.hood) {
      const b = pts[N - 5], h = pts[N], L = Math.hypot(h[0] - b[0], h[1] - b[1]) || 1, dx = (h[0] - b[0]) / L, dy = (h[1] - b[1]) / L, spread = 1 - 0.65 * P.limp;
      const at = (u, w) => [b[0] + dx * L * u + dy * w, b[1] + dy * L * u - dx * w], back = [], front = [];
      for (const [u, w] of [[0, 2], [0.25, 6], [0.5, 8], [0.72, 7.6], [0.92, 5.6], [1.08, 3]]) back.push(at(u, w * spread)), front.push(at(u, -2.4 * spread));
      F.begin().poly([...back, at(1.15, 0), ...front.reverse()]).paint({ R: 2, far: 0.6, mat: () => pal.skin });
      for (const u of [0.3, 0.55, 0.78]) for (let w = 3; w < 7 * spread; w += 1) F.shift(...at(u, w).map(Math.round), -1);
      for (const [u, w, c] of [[0.5, 5, 4], [0.5, 6, 5], [0.62, 5.4, 3], [0.62, 6.4, 4], [0.4, 5.6, 3], [0.74, 5.2, 4]]) F.set(...at(u, w * spread).map(Math.round), pal.gold[c]);
    }
    F.begin().tube(pts, rs);
    F.paint({ R: 1.6, mat: (x, y) => {
      let best = 0, bd = 1e9;
      for (let i = 0; i <= N; i++) {
        const d = (x - pts[i][0]) ** 2 + (y - pts[i][1]) ** 2;
        if (d < bd) (bd = d), (best = i);
      }
      if (y > pts[best][1] + rs[best] * 0.45) return pal.belly;
      const side = y < pts[best][1] ? 1 : 0;
      return (best + side) % 4 === 0 || (best % 4 === 1 && side) ? pal.band : pal.skin;
    } });
    const [hx, hy] = pts[N], ha = 0.2 * (P.sway ?? 0) - 0.15 * P.open, X = place(hx, hy, ha);
    const jaw = [[0, 0.4], [5.6, 0.6], [5.2, 1.6], [0.4, 1.8]].map(([x, y]) => turn(x, y, P.open * 0.7)).map(([x, y]) => X(x + 0.6, y + 0.2));
    if (P.open > 0.1) {
      F.begin().poly([X(0.8, -0.4), X(6.4, -0.6), jaw[1], X(0.8, 1)]);
      const [x0, y0, x1, y1] = F.box;
      for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
    }
    F.begin().poly(jaw).paint({ R: 0.9, mat: () => pal.belly });
    F.begin().poly([X(-1.6, -2.4), X(2.6, -3.2), X(6.6, -1.6), X(7.2, -0.2), X(6.4, 0.4), X(-1, 1.6)]).paint({ R: 1.6, slope: 1.2, mat: () => pal.skin });
    const [ex, ey] = X(3, -1.6).map(Math.round);
    F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2);
    if (P.eye === "shut") F.set(ex, ey, pal.skin[1]);
    else F.set(ex, ey, P.eye === "dizzy" ? pal.skin[4] : pal.eye);
    if (P.open > 0.3) F.set(...X(5.6, 0.4).map(Math.round), pal.fang), F.set(...X(5.6, 1.2).map(Math.round), pal.fang);
    if (pal.gold) {
      F.begin().poly([X(-0.4, -2.6), X(-0.2, -5.6), X(0.9, -4), X(1.9, -6.8), X(2.9, -4), X(3.9, -5.6), X(4.1, -2.9)]).paint({ R: 0.9, slope: 1.3, mat: () => pal.gold });
      F.set(...X(1.9, -3.4).map(Math.round), pal.gem);
      P.crownAt = X(1.9, -5);
    }
    P.tip = X(7.6, 0);
    P.head = [hx, hy];
  },
  fx(p, { P, pal, t }) {
    if (P.flick && !P.open) {
      const [x, y] = P.tip;
      p.dot(x, y, pal.tongue), p.dot(x + 1, y, pal.tongue), p.dot(x + 2, y - 0.6, pal.tongue), p.dot(x + 2, y + 0.6, pal.tongue);
    }
    if (P.crownAt && P.eye !== "shut") p.glow(P.crownAt[0], P.crownAt[1], 5, pal.gold[4], 0.2 + 0.08 * Math.sin(t * 3));
  },
});

function batWing(root, s, f, far, scale = 1) {
  const a0 = lerp(2.2, 3.5, s) + f * 0.9 * s + (far ? 0.15 : 0), L1 = 4 * scale, L2 = 5.4 * scale;
  const E = [root[0] + Math.cos(a0) * L1, root[1] + Math.sin(a0) * L1], a1 = a0 + lerp(-2.6, 0.3, s);
  const W = [E[0] + Math.cos(a1) * L2, E[1] + Math.sin(a1) * L2];
  const tips = [[0.5, 9], [1.3, 7.6], [2.1, 5.8]].map(([o, l]) => [W[0] + Math.cos(lerp(1.6, a1 + o, s)) * l * scale, W[1] + Math.sin(lerp(1.6, a1 + o, s)) * l * scale]);
  return { R: root, E, W, tips };
}
function paintBatWing(F, w, attach, pal, far) {
  const sc = (a, b) => lerp2(lerp2(a, b, 0.5), w.W, 0.3);
  F.begin().poly([w.R, w.E, w.W, w.tips[0], sc(w.tips[0], w.tips[1]), w.tips[1], sc(w.tips[1], w.tips[2]), w.tips[2], sc(w.tips[2], attach), attach]).paint({ R: 1.4, far: far ? 1 : 0, mat: () => pal.wing });
  F.begin().tube([w.R, w.E, w.W], [0.8, 0.7, 0.5]);
  for (const tp of w.tips) F.tube([w.W, tp], [0.5, 0.25]);
  F.paint({ R: 0.7, far: far ? 1 : 0, mat: () => pal.skin });
}
const beat = (ph) => Math.cos(TAU * (ph < 0.4 ? (ph / 0.4) * 0.5 : 0.5 + ((ph - 0.4) / 0.6) * 0.5));
const flier = (per) => ({
  idle(P, st, t) {
    const b = beat(wrap(t / per, 1));
    P.f = b;
    P.y = -1.2 * b;
  },
  move(P, st, t) {
    const b = beat(wrap(t / (per * 0.8), 1));
    P.f = b;
    P.y = -1.2 * b;
    P.a = 0.25;
  },
  wind(P, st, t, o) {
    const u = ease.outCubic(clamp(st / o.dur));
    P.f = lerp(beat(wrap(t / per, 1)), 1, u);
    P.y = -4 * u;
    P.x = -3 * u;
    P.a = -0.3 * u;
    P.open = u;
    P.glow = 1 + u;
  },
  strike(P, st, t) {
    const { k, r } = blow(st);
    P.x = lerp(lerp(-3, 12, k), 0, r);
    P.y = lerp(lerp(-4, 6, k), 0, r);
    P.a = lerp(lerp(-0.3, 0.6, k), 0, r);
    P.f = st < 0.2 ? 0.9 : beat(wrap(t / per, 1));
    P.s = st < 0.2 ? 0.55 : 1;
    P.open = st < 0.09 ? 1 : 1 - smooth(0.09, 0.2, st);
    P.claws = k * (1 - r);
  },
  hurt(P, st, t) {
    const i = imp(st);
    P.x = -3 * i;
    P.y = -2 * i;
    P.a = -0.8 * i;
    P.f = beat(wrap(t / (per * 0.6), 1));
    P.eye = st < 0.2 ? "shut" : "open";
  },
  stun(P, st, t) {
    P.f = Math.sin(t * 5) * 0.8;
    P.a = Math.sin(t * 2.5) * 0.5;
    P.y = 3 + Math.sin(t * 2) * 2;
    P.eye = "dizzy";
  },
  die(P, st) {
    P.a = 0.6 + 2.2 * smooth(0.1, 0.6, st);
    P.s = 1 - 0.7 * smooth(0.15, 0.6, st);
    P.f = -0.5;
    P.eye = "shut";
    P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.6, life: 0.4, size: 2, seed: 9 });
  },
});

export const bat = makeCritter({
  name: "Bat", desc: "A bat on leather wings, ears up, fangs bared: flitting, screeching with its wings flung up, diving to bite, tumbling when hit, falling dead.",
  grid: [-24, -32, 50, 56], fly: true,
  palettes: {
    night: { skin: R("#06040a", "#100a16", "#1c1226", "#2a1c38", "#3c2a4e", "#544068", "#6e5a86"), wing: R("#05030a", "#0e0814", "#180e22", "#241632", "#322044", "#422c58", "#56396e"), eye: hex("#ff5050"), glow: hex("#ff2020"), mouth: hex("#1a0408"), fang: hex("#f0e8e0"), rim: hex("#b48aff"), dust: DUST },
    cinder: { skin: R("#120604", "#2e0e08", "#5a1a0c", "#8a2e10", "#c4501a", "#f08a3a", "#ffd0a0"), wing: R("#0a0402", "#1c0806", "#36100a", "#561a0e", "#7e2a12", "#a84018", "#d06028"), eye: hex("#ffe060"), glow: hex("#ff8a20"), mouth: hex("#1a0408"), fang: hex("#f0e8e0"), rim: hex("#ff9a5a"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060"), embers: true },
  },
  base: () => ({ f: 0, s: 1, open: 0, claws: 0 }),
  act: flier(0.3),
  draw({ F, P, pal }) {
    const X = place(P.x, P.y, P.a);
    const wf = batWing(X(-0.6, -2.4), P.s, P.f, true), wn = batWing(X(0.6, -2.6), P.s, P.f, false);
    paintBatWing(F, wf, X(-3, 1.6), pal, true);
    F.begin().ellipse(...X(0, 0), 3.4, 4.2, P.a).ellipse(...X(2.6, -3.6), 2.4, 2.2, P.a);
    for (const dx of [0.6, 2.6]) F.poly([X(dx + 0.4, -5), X(dx - 0.6, -9), X(dx + 1.6, -5.6)]);
    F.tube([X(-0.6, 3.4), X(-1, 5.6)], [0.7, 0.5]).paint({ R: 1.6, mat: () => pal.skin, jag: (x, y) => 0.05 * (((x * 0.7 + y) * 0.6) % 1) });
    paintBatWing(F, wn, X(-2.6, 2), pal, false);
    const [ex, ey] = X(3.4, -4).map(Math.round);
    if (P.eye === "shut") F.set(ex, ey, pal.skin[1]);
    else F.set(ex, ey, P.eye === "dizzy" ? pal.skin[5] : pal.eye);
    if (P.open > 0.2) F.set(...X(4.4, -2.2).map(Math.round), pal.mouth), F.set(...X(4.2, -1.4).map(Math.round), pal.fang);
    else F.set(...X(4.6, -2.6).map(Math.round), pal.fang);
    P.eyeAt = [ex, ey];
  },
  fx(p, { P, pal, t }) {
    if (P.eye !== "shut") p.glow(P.eyeAt[0], P.eyeAt[1], 2.5, pal.glow, 0.4 * P.glow);
    if (pal.embers) for (let i = 0; i < 2; i++) {
      const k = wrap(t * 1.2 + i * 0.5, 1);
      p.dot(P.x - 2 - k * 6, P.y + 2 + k * 6, pal.skin[6], 1 - k);
    }
  },
});

export const hawk = makeCritter({
  name: "Hawk", desc: "A sky hawk, hook-beaked, wings fingered at the tips, tail fanned: beating on the air, rearing up with talons forward, stooping to strike, tumbling, falling dead.",
  grid: [-44, -46, 84, 74], fly: true,
  palettes: {
    sky: { skin: R("#0c0806", "#1e140c", "#322214", "#4a321e", "#664628", "#885e36", "#ae7c4a"), wing: R("#0a0806", "#1a120c", "#2c2014", "#40301e", "#584228", "#745834", "#947244"), breast: R("#1a1410", "#3a3022", "#625238", "#8e7a56", "#b8a078", "#dcc89c", "#f4e8c8"), beak: R("#1a1404", "#3a2c08", "#6a5010", "#a07c18", "#d8a828", "#ffd040", "#fff4a0"), eye: hex("#ffd040"), glow: hex("#ffa020"), mouth: hex("#1a0408"), rim: hex("#e8d8b0"), dust: DUST },
    storm: { skin: R("#0a0a10", "#14161e", "#20242e", "#303644", "#444c5c", "#5e6878", "#808a98"), wing: R("#08080e", "#121420", "#1c2030", "#2a3044", "#3a425a", "#505a76", "#6c7894"), breast: R("#14181e", "#2a3038", "#46505c", "#6a7684", "#949eaa", "#c0c8d0", "#f4f8fa"), beak: R("#1a1404", "#3a2c08", "#6a5010", "#a07c18", "#d8a828", "#ffd040", "#fff4a0"), eye: hex("#8fd6ff"), glow: hex("#8fd6ff"), mouth: hex("#1a0408"), rim: hex("#8fd6ff"), dust: DUST },
    volt: { skin: R("#140e02", "#2e2206", "#54400c", "#866616", "#b88e20", "#e2b832", "#fff0a0"), wing: R("#100a02", "#261a04", "#46320a", "#725212", "#a4781c", "#d4a42a", "#f8e080"), breast: R("#06102a", "#0c1c48", "#16306e", "#244a98", "#3a6cc8", "#6aa0f0", "#b8dcff"), beak: R("#0a0a10", "#16161e", "#262832", "#3a3e4a", "#565c6a", "#7a8292", "#a8b0be"), eye: hex("#ffffff"), glow: hex("#ffe14a"), mouth: hex("#1a0408"), rim: hex("#fff6a0"), dust: DUST, spark: hex("#fff6a0") },
    thunder: { skin: R("#04081a", "#0a1430", "#12224e", "#1c3672", "#28509e", "#3e72cc", "#78a8f0"), wing: R("#03061a", "#08102c", "#0e1c46", "#182c68", "#24448e", "#3662ba", "#5a8ae0"), breast: R("#141a2a", "#28324a", "#46526e", "#6e7c98", "#9cacc4", "#ccd8ea", "#f4f8ff"), beak: R("#2a1a04", "#5a3a08", "#9a6a10", "#d09a20", "#ffd040", "#fff09a", "#ffffff"), crest: R("#2a1a04", "#5a3a08", "#9a6a10", "#d09a20", "#ffd040", "#fff09a", "#ffffff"), eye: hex("#fff6a0"), glow: hex("#8fd6ff"), mouth: hex("#1a0408"), rim: hex("#bfe4ff"), dust: DUST, spark: hex("#e8f6ff") },
  },
  base: () => ({ f: 0, s: 1, open: 0, claws: 0 }),
  act: flier(0.42),
  draw({ F, P, pal, t }) {
    const X = place(P.x, P.y, P.a);
    const wing = (far) => {
      const root = X(far ? 0.6 : -0.4, -2.4), a0 = lerp(2.2, 3.55, P.s) + P.f * 0.9 * P.s + (far ? 0.12 : 0), E = [root[0] + Math.cos(a0) * 5.4, root[1] + Math.sin(a0) * 5.4], a1 = a0 + lerp(-2.4, 0.2, P.s), W = [E[0] + Math.cos(a1) * 6, E[1] + Math.sin(a1) * 6];
      F.begin().tube([root, E, W], [2.2, 1.8, 1.2]);
      for (let i = 0; i < 6; i++) {
        const a = lerp(1.7, a1 + 0.15 + i * 0.32, P.s), L = (9 - i * 0.7) * lerp(0.7, 1, P.s), base = lerp2(W, E, i * 0.12);
        F.tube([base, [base[0] + Math.cos(a) * L, base[1] + Math.sin(a) * L]], [1.1, 0.4]);
      }
      F.paint({ R: 1.2, far: far ? 1 : 0, mat: () => pal.wing });
      if (!far) P.wtip = [W[0] + Math.cos(a1 + 0.3) * 8, W[1] + Math.sin(a1 + 0.3) * 8];
    };
    wing(true);
    if (pal.crest) for (const [dy, ph] of [[0.4, 0], [1.8, 1.3]]) {
      const pts = [];
      for (let j = 0; j <= 7; j++) pts.push(X(-10 - j * 2.3, dy + P.f * 0.5 + Math.sin(t * 6 - j * 0.8 + ph) * j * 0.32));
      F.begin().tube(pts, [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.45, 0.4]).paint({ R: 0.6, far: 1, mat: () => pal.crest });
    }
    F.begin().poly([X(-4, 0), X(-11, -1.6 + P.f), X(-11.4, 2.6 + P.f), X(-4, 2.4)]).paint({ R: 1, mat: () => pal.wing });
    const cl = P.claws;
    F.begin().tube([X(-0.4, 3), X(1 + 3 * cl, 6 + cl)], [0.8, 0.6]).tube([X(-1.6, 3), X(-0.6 + 3 * cl, 6.4 + cl)], [0.8, 0.6]).paint({ R: 0.7, mat: () => pal.beak });
    F.begin().ellipse(...X(0, 0), 5, 3.4, P.a).ellipse(...X(4.2, -2.6), 2.6, 2.4, P.a).paint({ R: 2, mat: (x, y) => (y > X(0, 0.4)[1] ? pal.breast : pal.skin) });
    F.begin().poly([X(5.8, -3.6), X(8.8, -2.6), X(8.6, -1), X(7.6, -1.4), X(6, -1.6)]).paint({ R: 0.8, slope: 1.4, mat: () => pal.beak });
    if (P.open > 0.2) F.set(...X(7.4, -1.6).map(Math.round), pal.mouth);
    wing(false);
    if (pal.crest) {
      F.begin();
      for (const [x0, k] of [[5, 1], [3.8, 0.85], [2.6, 0.7]]) F.tube([X(x0, -4.6), X(x0 - 1.4 * k, -7.6 * k), X(x0 + 0.2 * k, -8.6 * k), X(x0 - 3.4 * k, -12.4 * k)], [1.2, 1, 0.9, 0.4]);
      F.paint({ R: 0.8, slope: 1.3, mat: () => pal.crest });
    }
    const [ex, ey] = X(5, -3.4).map(Math.round);
    F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2);
    if (P.eye === "shut") F.set(ex, ey, pal.skin[1]);
    else F.set(ex, ey, P.eye === "dizzy" ? pal.skin[5] : pal.eye);
    P.eyeAt = [ex, ey];
  },
  fx(p, { P, pal, t, state }) {
    if (P.eye !== "shut" && pal.glow) p.glow(P.eyeAt[0], P.eyeAt[1], 2, pal.glow, 0.25 * P.glow);
    if (pal.spark && P.wtip && state !== "die") {
      const f = Math.floor(t * 14);
      for (let i = 0; i < (pal.crest ? 4 : 2); i++) {
        if (rand(f, i) < 0.45) continue;
        let [x, y] = P.wtip;
        x += (rand(f, i, 2) - 0.5) * 8;
        y += (rand(f, i, 3) - 0.5) * 6;
        p.dot(x, y, pal.spark);
        p.dot(x + 1, y + (rand(f, i, 4) < 0.5 ? 1 : -1), pal.spark, 0.7);
      }
      if (pal.crest) p.glow(P.x, P.y - 2, 12, pal.glow, 0.12 + 0.06 * Math.sin(t * 9));
    }
  },
});

export const flameskull = makeCritter({
  name: "Flame Skull", desc: "A skull trailing a mane of fire: bobbing, its jaw clacking, the flames flaring as it draws breath, spitting fire with a recoil, jolted, dizzy, guttering out and dropping to crack on the floor.",
  grid: [-30, -30, 56, 54], fly: true, fallAt: 0.3,
  palettes: {
    fire: { bone: R("#120e0c", "#2a221c", "#463a2e", "#6a5a46", "#968466", "#c4b28e", "#ece0c0"), fire: R("#ffffff", "#fff4a0", "#ffd040", "#ff9a20", "#e05a10", "#a02a08", "#5a1004", "#2a0602", "#120200"), hollow: hex("#1a0602"), eye: hex("#ffe8a0"), glow: hex("#ff6a10"), rim: hex("#ff9a5a"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060") },
    blaze: { bone: R("#1a120a", "#3a2a18", "#5e4a30", "#8a7250", "#b89e76", "#e2cca2", "#fff4d8"), fire: R("#ffffff", "#fff8c0", "#ffec80", "#ffd040", "#f0a020", "#c86a10", "#7a3a08", "#3a1a04", "#1a0a02"), hollow: hex("#1a0a02"), eye: hex("#fff8c0"), glow: hex("#ffb020"), rim: hex("#ffd890"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060") },
    skyburn: { bone: R("#2a1a14", "#5a3a2a", "#8a6448", "#c09a74", "#e8ccaa", "#fff0dc", "#ffffff"), fire: R("#ffffff", "#fffce0", "#fff0a0", "#ffd860", "#ffa830", "#e06a18", "#902c08", "#401004", "#1a0602"), horn: R("#0a0608", "#1e1418", "#342630", "#4c3a46", "#685462", "#8a7484", "#b6a0b0"), soul: R("#ffffff", "#c8f0ff", "#6ad0ff", "#2a8ae0", "#1440a0"), hollow: hex("#2a0802"), eye: hex("#ffffff"), glow: hex("#ffd060"), rim: hex("#fff0c0"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060") },
    soul: { bone: R("#0c0a10", "#1c1824", "#2e283a", "#463e54", "#625870", "#86789a", "#ac9ec4"), fire: R("#ffffff", "#e8d8ff", "#c8a0ff", "#9a60ff", "#6a30e0", "#4018a0", "#200a60", "#100430", "#080218"), hollow: hex("#0a0418"), eye: hex("#f0d8ff"), glow: hex("#9a40ff"), rim: hex("#b48aff"), dust: R("#14101c", "#2a2238", "#463a58", "#6a5a80") },
  },
  base: () => ({ jaw: 0.1, flare: 1, out: 0 }),
  act: {
    idle(P, st, t) {
      P.y = Math.sin(t * 2.4) * 1.6;
      P.jaw = 0.1 + 0.3 * Math.max(0, Math.sin(t * 14)) * bump(wrap(st, 3), 1.2, 1.7);
      P.a = Math.sin(t * 1.3) * 0.08;
    },
    move(P, st, t) {
      P.y = Math.sin(t * 3) * 1.4;
      P.a = 0.18;
      P.flare = 1.3;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.flare = 1 + 1.2 * u;
      P.jaw = 0.1 + 0.8 * u;
      P.x = -2 * u;
      P.a = -0.2 * u + Math.sin(t * 40) * 0.04 * smooth(0.6, 1, u);
      P.glow = 1 + 1.4 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.x = lerp(lerp(-2, -5, k), 0, r);
      P.a = lerp(lerp(-0.2, -0.45, k), 0, r);
      P.jaw = lerp(1, 0.1, smooth(0.1, 0.4, st));
      P.flare = lerp(2.2, 1, r);
      P.spit = st;
    },
    hurt(P, st) {
      const i = imp(st);
      P.x = -3 * i;
      P.a = -0.6 * i;
      P.jaw = 0.5 * Math.max(0, i);
      P.eye = st < 0.2 ? "shut" : "open";
    },
    stun(P, st, t) {
      P.a = Math.sin(t * 3) * 0.5;
      P.y = 3;
      P.flare = 0.5 + 0.2 * Math.sin(t * 9);
      P.eye = "dizzy";
    },
    die(P, st) {
      P.out = smooth(0, 0.35, st);
      P.flare = 1 - P.out;
      P.a = 1.2 * smooth(0.3, 0.7, st);
      P.jaw = 0.5;
      P.eye = "shut";
      P.crack = st > 0.75 ? 1 : 0;
      P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.75, life: 0.45, size: 2.4, seed: 4 });
    },
  },
  draw({ F, P, pal }) {
    const X = place(P.x, P.y, P.a), bn = pal.bone;
    const ja = P.jaw * 0.7, jaw = [[0, 0], [4.2, 0.4], [4.5, 1.2], [4, 2.1], [0.4, 1.9]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => X(x - 1.4, y + 1.8));
    const horn = (far) => {
      const d = far ? 1.2 : 0, pts = [X(-0.6 + d, -5.6), X(-3.6 + d, -9), X(-7.8 + d, -9), X(-10 + d, -5.4), X(-8.8 + d, -1.6), X(-6 + d, -1.2)];
      F.begin().tube(pts, [2.2, 2.1, 1.9, 1.6, 1.2, 0.6]).paint({ R: 1.2, far: far ? 1 : 0, mat: () => pal.horn });
      for (let i = 1; i < 5; i++) F.shift(...lerp2(pts[i], pts[i + 1], 0.5).map(Math.round), -1);
    };
    if (pal.horn) horn(true);
    F.begin().poly(jaw).paint({ R: 1, mat: () => bn });
    F.begin().ellipse(...X(-2, -2.2), 4.6, 4.3, P.a).poly([X(-1.2, -3.4), X(2, -4.1), X(3.1, -2.8), X(2.8, -1.8), X(3.4, -0.6), X(3.1, 0.8), X(2.8, 1.6), X(-1.6, 1.6)]);
    F.bump(...X(1.6, -3.4), 1.8, 0.8, 0.9).paint({ R: 2.4, slope: 1.2, mat: () => bn });
    for (const [x, y] of [[0.4, -2.4], [1.4, -2.4], [0.4, -1.4], [1.4, -1.4]]) F.set(...X(x, y).map(Math.round), pal.hollow);
    for (const [x, y] of [[2.6, -0.4], [2.7, 0.4]]) F.set(...X(x, y).map(Math.round), pal.hollow);
    for (let x = -0.4; x <= 2.6; x += 0.75) F.set(...X(x, 1.9).map(Math.round), Math.round(x * 1.33) % 2 ? bn[6] : pal.hollow);
    if (P.crack) for (const [x, y] of [[-3, -5], [-2.4, -4], [-2.8, -3]]) F.set(...X(x, y).map(Math.round), pal.hollow);
    if (pal.horn) horn(false);
    const e = X(0.9, -1.9).map(Math.round);
    if (P.eye !== "shut") F.set(...e, P.eye === "dizzy" ? mix(pal.eye, pal.hollow, 0.5) : pal.eye);
    P.eyeAt = e;
    P.mouth = X(3.6, 1.4);
  },
  fx(p, { P, pal, t }) {
    const fl = P.flare, a = P.a, n = 9;
    for (let i = 0; i < n; i++) {
      const k = wrap(t * 2.6 + i / n, 1), [cx, cy] = place(P.x, P.y, a)(-4 - k * 9 * fl, -4 + (i % 3) - k * 5 * fl);
      const heat = clamp(Math.round(1 + k * 5), 0, 8), r = (1.6 - k) * fl;
      if (fl > 0.05) for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) if (xx * xx + yy * yy <= r * r) p.dot(cx + xx + Math.sin(k * 7 + i), cy + yy, pal.fire[heat], (1 - k) * Math.min(1, fl));
    }
    if (fl > 0.05) p.glow(P.x - 2, P.y - 3, 10 * fl, pal.fire[3], 0.35 * Math.min(1.4, fl));
    if (P.eye !== "shut") p.glow(P.eyeAt[0], P.eyeAt[1], 3, pal.glow, 0.5 * P.glow);
    if (P.spit != null && P.spit < 0.25) {
      const k = P.spit / 0.25, [mx, my] = P.mouth;
      p.glow(mx + 2, my, 8 * (1 - k), pal.fire[2], 0.7 * (1 - k));
    }
    if (P.out > 0 && P.out < 1) for (let i = 0; i < 5; i++) p.dot(P.x - 2 + Math.cos(i * 1.3) * 6 * P.out, P.y - 4 - P.out * 10 - i, pal.dust[2], 1 - P.out);
    if (pal.soul && fl > 0.05) for (let i = 0; i < 6; i++) {
      const a = t * 1.7 + (i / 6) * TAU, z = Math.sin(a), x = P.x - 1 + Math.cos(a) * 13, y = P.y - 1 + z * 3.4, k = (z > 0 ? 1 : 0.4) * Math.min(1, fl), fk = Math.sin(t * 13 + i * 2) > 0 ? 1 : 0;
      p.dot(x, y, pal.soul[1], k), p.dot(x, y - 1, pal.soul[2], k), p.dot(x + 1, y, pal.soul[2], k * 0.8), p.dot(x - 1, y, pal.soul[3], k * 0.8);
      p.dot(x, y - 2 - fk, pal.soul[3], k * 0.7), p.dot(x, y + 1, pal.soul[3], k * 0.6);
      if (z > 0) p.glow(x, y, 4, pal.soul[2], 0.25 * k);
    }
  },
});

export const eye = makeCritter({
  name: "Watcher", desc: "A floating eye in a cup of veined lids, the iris tracking: looking about and blinking, narrowing to a glowing slit to fire, squeezed shut when struck, the iris spinning when dazed, closing and dropping dead.",
  grid: [-32, -30, 60, 54], fly: true,
  palettes: {
    watcher: { lid: R("#0a0408", "#1c0a12", "#30121e", "#4a1c2c", "#68283c", "#8a3a50", "#b05068"), white: R("#2a1e1e", "#4a3434", "#7a5a56", "#a88480", "#d0b0a8", "#ecd8d0", "#fff4f0"), iris: hex("#c03020"), irisHot: hex("#ff8040"), pupil: hex("#0a0204"), vein: hex("#a02030"), glow: hex("#ff4020"), eye: hex("#ff8040"), rim: hex("#ff9a8a"), dust: DUST },
    judge: { lid: R("#1e1606", "#4a3810", "#7c5c1c", "#b08a30", "#e0c060", "#f4e090", "#fff8d0"), white: R("#2a2618", "#4e4834", "#807658", "#b0a684", "#d8d0b0", "#f2ecd8", "#fffcf2"), iris: hex("#d89018"), irisHot: hex("#fff080"), pupil: hex("#2a1004"), vein: hex("#b09040"), glow: hex("#fff080"), eye: hex("#fff080"), rim: hex("#fff8e0"), dust: DUST },
    wrath: { lid: R("#2a1a04", "#5a3a08", "#9a6a10", "#d09a20", "#f0c040", "#fff09a", "#ffffff"), white: R("#2a2618", "#4e4834", "#807658", "#b0a684", "#d8d0b0", "#f2ecd8", "#fffcf2"), iris: hex("#ffb020"), irisHot: hex("#ffffff"), pupil: hex("#3a1004"), vein: hex("#d0a040"), glow: hex("#fff4b0"), eye: hex("#ffffff"), rim: hex("#ffffff"), dust: DUST, feather: R("#2a2416", "#5a5030", "#9a8a5a", "#d0c090", "#f0e4c0", "#fff8e8", "#ffffff"), wings6: true },
    seraph: { lid: R("#2a2008", "#4a3a10", "#6a5420", "#94782e", "#c0a040", "#e8cc70", "#fff0b0"), white: R("#2a2416", "#4a4230", "#7a704e", "#aaa078", "#d4cca4", "#f0ead0", "#fffcf0"), iris: hex("#3a8ad8"), irisHot: hex("#a0e0ff"), pupil: hex("#0a0a18"), vein: hex("#c8a040"), glow: hex("#fff0a0"), eye: hex("#a0e0ff"), rim: hex("#fff4c0"), dust: DUST, wings: true },
  },
  base: () => ({ look: 0, lid: 0.15, iris: 1, spin: 0 }),
  act: {
    idle(P, st, t) {
      P.y = Math.sin(t * 2) * 1.6;
      P.look = Math.sin(t * 0.9) * 0.8 + (wrap(st, 4) > 2.4 ? 0.6 : 0);
      P.lid = wrap(st, 4) > 3.8 ? 1 : 0.15;
    },
    move(P, st, t) {
      P.y = Math.sin(t * 2.6) * 1.4;
      P.look = 1;
      P.a = 0.1;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.look = 1;
      P.lid = 0.15 + 0.45 * u;
      P.iris = 1 - 0.5 * u;
      P.glow = 1 + 1.6 * u;
      P.x = -1.5 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.x = lerp(lerp(-1.5, -4, k), 0, r);
      P.lid = lerp(0.6, 0.15, r);
      P.look = 1;
      P.glow = lerp(2.6, 1, r);
      P.fire = st;
    },
    hurt(P, st) {
      const i = imp(st);
      P.x = -3 * i;
      P.lid = st < 0.25 ? 0.9 : 0.15;
      P.a = -0.3 * i;
    },
    stun(P, st, t) {
      P.spin = t * 6;
      P.lid = 0.45;
      P.y = 2 + Math.sin(t * 2) * 2;
      P.a = Math.sin(t * 1.5) * 0.3;
    },
    die(P, st) {
      P.lid = smooth(0.05, 0.35, st);
      P.a = 1.4 * smooth(0.2, 0.7, st);
      P.glow = 0;
      P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.6, life: 0.4, size: 2.2, seed: 5 });
    },
  },
  draw({ F, P, pal, t }) {
    const X = place(P.x, P.y, P.a), r = 6.4;
    if (pal.wings6) for (const far of [1, 0]) for (const [k, a0, L] of [[0, -2.1, 14], [1, -2.85, 16], [2, 2.6, 12]]) {
      const a = a0 + Math.sin(t * 6 + k * 1.1) * 0.16 * (1 - (P.lid > 0.9 ? 1 : 0)) + (far ? 0.2 : 0), root = X(-2.4, -1.6 + k * 1.8);
      F.begin();
      for (let i = 0; i < 5; i++) {
        const b = a + (i - 2) * 0.2, l = L * (1 - Math.abs(i - 2) * 0.14), m = [root[0] + Math.cos(a) * 3, root[1] + Math.sin(a) * 3];
        F.tube([m, [m[0] + Math.cos(b) * l * 0.8, m[1] + Math.sin(b) * l * 0.8]], [1.1, 0.35]);
      }
      F.tube([root, [root[0] + Math.cos(a) * 4, root[1] + Math.sin(a) * 4]], [2, 1.6]);
      F.paint({ R: 1, far, mat: () => pal.feather });
    }
    if (pal.wings) for (const [s, far] of [[-1, 1], [1, 0]]) {
      const f = Math.sin(t * 9) * 0.4;
      F.begin();
      for (let i = 0; i < 4; i++) F.tube([X(-3, -2 + i * 1.2), X(-9 - i * 0.6, -6 + i * 2.6 + f * 3)], [1.2, 0.4]);
      F.paint({ R: 0.8, far, mat: () => pal.lid });
    }
    F.begin().ellipse(...X(0, 0), r, r, P.a).paint({ R: 4, mat: () => pal.white });
    const lx = P.look * 2.2 * Math.cos(P.spin), ly = P.spin ? Math.sin(P.spin) * 2 : 0, [ix, iy] = X(lx, ly), ir = 2.8 * P.iris;
    for (let y = Math.floor(iy - 3); y <= Math.ceil(iy + 3); y++)
      for (let x = Math.floor(ix - 3); x <= Math.ceil(ix + 3); x++) {
        const dx = (x + 0.5 - ix) / ir, dy = (y + 0.5 - iy) / 2.8, d = dx * dx + dy * dy;
        if (d <= 1 && F.filled(x, y)) F.set(x, y, d < 0.25 ? pal.pupil : dy < -0.3 && dx < 0 ? pal.irisHot : pal.iris);
      }
    F.set(Math.round(ix - 1), Math.round(iy - 1), pal.white[6]);
    for (const [a0, len] of [[2.6, 4], [3.6, 3.4], [4.2, 3.6], [2.0, 3]]) for (let k = 0; k < len; k++) F.set(...X(Math.cos(a0) * (r - 0.6 - k), Math.sin(a0) * (r - 0.6 - k) + Math.sin(k) * 0.6).map(Math.round), pal.vein);
    const lid = (top) => {
      const c = P.lid * r * 1.05;
      F.begin().ellipse(...X(0, 0), r + 0.8, r + 0.8, P.a);
      const mask = (x, y) => {
        const [ux, uy] = turn(x - P.x, y - P.y, -P.a);
        return top ? uy < -r + c : uy > r - c * 0.8;
      };
      const [x0, y0, x1, y1] = F.box;
      for (let iy2 = y0; iy2 <= y1; iy2++) for (let ix2 = x0; ix2 <= x1; ix2++) if (F.m[iy2 * F.w + ix2] && !mask(F.x0 + ix2 + 0.5, F.y0 + iy2 + 0.5)) F.m[iy2 * F.w + ix2] = 0;
      F.paint({ R: 1.4, mat: () => pal.lid });
    };
    lid(true);
    lid(false);
    P.iAt = [ix, iy];
  },
  fx(p, { P, pal, t, state, st }) {
    if (pal.wings6 && !(state === "die" && st > 0.5)) {
      const cx = P.x - 1.4, cy = P.y - 11 + Math.sin(t * 2) * 0.6;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU, x = cx + Math.cos(a) * 6.5, y = cy + Math.sin(a) * 1.8 + Math.cos(a) * 0.9;
        p.dot(x, y, Math.sin(a) > 0 ? pal.lid[6] : pal.lid[4]);
      }
      p.glow(cx, cy, 9, pal.glow, 0.2);
    }
    p.glow(P.iAt[0], P.iAt[1], 3 + 2 * P.glow, pal.glow, 0.25 * P.glow);
    if (P.fire != null && P.fire < 0.2) p.glow(P.iAt[0] + 2, P.iAt[1], 10 * (1 - P.fire / 0.2), pal.eye, 0.7);
  },
});

export const wraith = makeCritter({
  name: "Wraith", desc: "A hooded wraith trailing into tatters, clawed hands, eyes like coals in the hood: drifting, rising with its hands up and glowing, reaching to call hands up out of the ground, flinching, guttering, and coming apart into smoke.",
  grid: [-26, -30, 54, 58], fly: true, alpha: 0.82,
  palettes: {
    shade: { robe: R("#05040a", "#0c0a16", "#161226", "#221c38", "#30284e", "#423866", "#584c84"), skin: R("#0a0a10", "#1a1a24", "#2c2c3a", "#424254", "#5c5c70", "#7c7c92", "#a4a4ba"), eye: hex("#c8a0ff"), glow: hex("#8a40ff"), mouth: hex("#04020a"), rim: hex("#b48aff"), dust: R("#14101c", "#2a2238", "#463a58", "#6a5a80") },
  },
  base: () => ({ hands: 0, stream: 0, gone: 0 }),
  act: {
    idle(P, st, t) {
      P.y = Math.sin(t * 1.8) * 2;
      P.stream = Math.sin(t * 1.6) * 0.4;
    },
    move(P, st, t) {
      P.y = Math.sin(t * 2.2) * 1.6;
      P.a = 0.2;
      P.stream = -0.6;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.y = -5 * u;
      P.hands = u;
      P.glow = 1 + 1.6 * u;
      P.a = -0.12 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.hands = lerp(lerp(1, 1.6, k), 0, r);
      P.y = lerp(-5, 0, r);
      P.x = lerp(2 * k, 0, r);
      P.glow = lerp(2.4, 1, r);
    },
    hurt(P, st) {
      const i = imp(st);
      P.x = -3 * i;
      P.a = -0.4 * i;
      P.eye = st < 0.2 ? "shut" : "open";
    },
    stun(P, st, t) {
      P.a = Math.sin(t * 2) * 0.3;
      P.y = 2;
      P.eye = "dizzy";
      P.glow = 0.5;
    },
    die(P, st) {
      P.gone = smooth(0.1, 1.0, st);
      P.y = -8 * P.gone;
      P.eye = st > 0.4 ? "shut" : "open";
    },
  },
  draw({ F, P, pal, t }) {
    if (P.gone > 0.95) return;
    const X = place(P.x, P.y, P.a), sw = P.stream;
    const tail = [];
    for (let i = 0; i <= 6; i++) tail.push(X(-1 - i * 1.4 + sw * i * 0.8 + Math.sin(t * 3 + i) * 0.6, 4 + i * 2.6 * (1 - P.gone * 0.6)));
    F.begin().poly([X(-5, -4), X(4.6, -4), X(5.6, 3), ...tail.slice(2).map(([x, y], i) => [x + (i % 2 ? 1.6 : -1.6), y]).reverse().slice(0, 1), tail[6], X(-6.4, 6)]);
    F.tube(tail, [5, 4.6, 4, 3.2, 2.4, 1.4, 0.5]);
    tufts(F, tail, 2, 6, 1.6, 2, (x, y) => F.has(x, y), 91, 0.8, 0.5);
    F.paint({ R: 2.6, mat: () => pal.robe, jag: (x, y) => 0.05 * (((x * 0.4 + y) * 0.5) % 1) });
    F.begin().poly([X(-5, 0), X(-5.6, -6), X(-2, -10.4), X(2.4, -10.6), X(5.6, -7), X(6.2, -2.6), X(4, 0.6)]).paint({ R: 2.4, mat: () => pal.robe });
    F.begin().poly([X(1, -7.4), X(5, -5), X(5.2, -1.4), X(1.6, -1)]);
    const [x0, y0, x1, y1] = F.box;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
    F.begin();
    for (const [far, dx] of [[1, -1.4], [0, 1.4]]) {
      const h = P.hands, sh = X(dx, -2), hand = X(dx + 5 + 2 * h, 3 - 9 * h + (far ? 1 : 0));
      F.begin().tube([sh, lerp2(sh, hand, 0.55), hand], [1.8, 1.4, 1]).paint({ R: 1.2, far, mat: () => pal.robe });
      F.begin();
      for (let i = 0; i < 3; i++) F.tube([hand, [hand[0] + 2 + i * 0.4, hand[1] - 1 + i * 1.1]], [0.6, 0.3]);
      F.paint({ R: 0.7, far, mat: () => pal.skin });
      if (!far) P.hand = hand;
    }
    const e1 = X(3.8, -4.4).map(Math.round), e2 = X(2.2, -4).map(Math.round);
    if (P.eye !== "shut") F.set(...e1, pal.eye), F.set(...e2, mix(pal.eye, pal.mouth, 0.4));
    P.eyeAt = e1;
  },
  fx(p, { P, pal, t }) {
    if (P.eye !== "shut" && P.gone < 0.9) p.glow(P.eyeAt[0], P.eyeAt[1], 3 + P.glow, pal.glow, 0.45 * P.glow);
    if (P.hands > 0.2 && P.hand) p.glow(P.hand[0] + 2, P.hand[1], 4 + 4 * P.hands, pal.glow, 0.4 * P.hands);
    const n = P.gone > 0 ? 10 : 3;
    for (let i = 0; i < n; i++) {
      const k = wrap(t * 0.6 + i / n, 1), x = P.x - 4 + rand(i, 7) * 9 + Math.sin(k * 5 + i) * 2, y = P.y + 8 - k * (14 + P.gone * 16);
      p.dot(x, y, pal.dust[2 + (i % 2)], (1 - k) * (0.4 + P.gone * 0.5));
    }
  },
});

export const wisp = makeCritter({
  name: "Wisp", desc: "A wisp of living flame round a bright core, motes circling it: flickering, swelling bright to mend its kin, pulsing it out, guttering when struck, dimmed and wandering when dazed, puffing out in sparks.",
  grid: [-16, -20, 34, 36], fly: true,
  palettes: {
    gold: { core: R("#2a2008", "#6a5418", "#b09040", "#e8d8a0", "#fff4c0", "#fffce8", "#ffffff"), flame: R("#3a2a08", "#7a5810", "#c08a18", "#f0b830", "#ffd860", "#fff0a0", "#fffce0"), glow: hex("#ffd060"), rim: hex("#fff0a0"), dust: R("#3a2a08", "#7a5810", "#c08a18", "#fff0a0") },
    spirit: { core: R("#0a1a20", "#14404a", "#2a7880", "#5ac0c0", "#a0f0e8", "#e0fff8", "#ffffff"), flame: R("#06141a", "#0e2e3a", "#1a5a6a", "#2a90a0", "#50c8d0", "#a0f0f0", "#e8ffff"), glow: hex("#60e0e0"), rim: hex("#a0f0f0"), dust: R("#06141a", "#1a5a6a", "#50c8d0", "#e8ffff") },
  },
  base: () => ({ bright: 1, swell: 0, out: 0 }),
  act: {
    idle(P, st, t) {
      P.y = Math.sin(t * 2.2) * 2;
      P.bright = 1 + 0.15 * Math.sin(t * 11);
    },
    move(P, st, t) {
      P.y = Math.sin(t * 2.8) * 1.6;
      P.a = 0.3;
      P.bright = 1.1;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.swell = u;
      P.bright = 1 + 1.2 * u;
    },
    strike(P, st) {
      P.swell = 1 - smooth(0.05, 0.3, st);
      P.bright = 2.2 - 1.2 * smooth(0.05, 0.6, st);
      P.pulse = st;
    },
    hurt(P, st) {
      P.x = -3 * imp(st);
      P.bright = st < 0.2 ? 0.4 : 1;
    },
    stun(P, st, t) {
      P.bright = 0.5 + 0.2 * Math.sin(t * 13);
      P.x = Math.sin(t * 1.4) * 3;
      P.y = Math.cos(t * 1.9) * 2;
    },
    die(P, st) {
      P.out = smooth(0, 0.5, st);
      P.bright = 1 - P.out;
    },
  },
  draw({ F, P, pal }) {
    if (P.out > 0.95) return;
    const s = 1.35 * (1 + 0.4 * P.swell - 0.6 * P.out);
    F.begin().ellipse(P.x, P.y, 3.2 * s, 3.6 * s).paint({ R: 2.4, mat: () => pal.core, lift: 0.25 * (P.bright - 1) });
  },
  fx(p, { P, pal, t }) {
    if (P.out > 0.95) return;
    const s = 1.4 * (1 + 0.4 * P.swell) * (1 - P.out), br = P.bright;
    for (let i = 0; i < 11; i++) {
      const k = wrap(t * 2 + i / 11, 1), x = P.x + Math.sin(i * 2.1 + t * 3) * 2.8 * s * (1 - k * 0.5) - P.a * k * 6, y = P.y - 2 - k * 11 * s;
      const c = pal.flame[clamp(Math.round(6 - k * 5), 0, 6)];
      p.dot(x, y, c, (1 - k) * Math.min(1, br));
      if (k < 0.5) p.dot(x + 1, y, c, (1 - k) * 0.6 * Math.min(1, br));
    }
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * TAU) / 3;
      p.dot(P.x + Math.cos(a) * 7 * s, P.y + Math.sin(a) * 3 * s, pal.core[5], 0.9 * Math.min(1, br));
    }
    p.glow(P.x, P.y, 7 + 5 * s, pal.glow, 0.4 * br);
    if (P.pulse != null && P.pulse < 0.5) {
      const k = P.pulse / 0.5;
      for (let a = 0; a < TAU; a += 0.35) p.dot(P.x + Math.cos(a) * (4 + 16 * k), P.y + Math.sin(a) * (3 + 10 * k), pal.core[5], 1 - k);
    }
    if (P.out > 0 && P.out < 1) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      p.dot(P.x + Math.cos(a) * 9 * P.out, P.y + Math.sin(a) * 9 * P.out - P.out * 4, pal.flame[4], 1 - P.out);
    }
  },
});

export const jelly = makeCritter({
  name: "Jellyfish", desc: "A jellyfish of glass and light: its bell pulsing it along, its trailing arms swaying, gathering a charge with the bell clenched, loosing it, crumpling when struck, dazed and drifting, the bell going limp as it sinks dead.",
  grid: [-18, -16, 38, 44], fly: true, alpha: 0.85, fallAt: 0.2,
  palettes: {
    volt: { bell: R("#140a30", "#2a1660", "#4a2a98", "#7048d0", "#a080f0", "#d0c0ff", "#f8f4ff"), arm: R("#0e0820", "#1e1244", "#382470", "#5838a8", "#8060d8", "#b0a0f8", "#e8e0ff"), spark: hex("#fff8a0"), glow: hex("#a080ff"), rim: hex("#e0d8ff"), dust: DUST },
    pearl: { bell: R("#1e1a28", "#3c364c", "#6a6280", "#9c94b0", "#ccc6dc", "#eceaf6", "#ffffff"), arm: R("#2a1018", "#4a2030", "#7a3a50", "#b06078", "#e090a8", "#f8c4d4", "#fff0f4"), coral: R("#2a0608", "#5a1016", "#962028", "#d0404a", "#f07068", "#ffb0a0", "#ffe8e0"), spark: hex("#ffffff"), glow: hex("#e8e0ff"), rim: hex("#ffffff"), dust: DUST, water: true, pearls: true },
    tide: { bell: R("#06142a", "#0c2a50", "#124a86", "#1c78b8", "#3cb0e0", "#90e0f5", "#d6fbff"), arm: R("#041020", "#0a2240", "#103c6a", "#1a6098", "#2e90c8", "#80d0f0", "#d0f4ff"), spark: hex("#d6fbff"), glow: hex("#3cb0e0"), rim: hex("#d6fbff"), dust: DUST, water: true },
  },
  base: () => ({ pulse: 0, charge: 0, limp: 0, lash: 0 }),
  act: {
    idle(P, st, t) {
      const ph = wrap(t / 1.4, 1);
      P.pulse = bump(ph, 0, 0.35);
      P.y = -2 * ease.outQuad(clamp(ph / 0.4)) + 2 * ph;
    },
    move(P, st, t) {
      const ph = wrap(t / 0.9, 1);
      P.pulse = bump(ph, 0, 0.35);
      P.y = -3 * ease.outQuad(clamp(ph / 0.4)) + 3 * ph;
      P.a = 0.2;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.pulse = 0.7 * u;
      P.charge = u;
      P.glow = 1 + 1.5 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.pulse = lerp(0.7, 0, k);
      P.lash = k * (1 - r);
      P.charge = 1 - smooth(0.05, 0.3, st);
      P.zap = st;
    },
    hurt(P, st) {
      const i = imp(st);
      P.x = -3 * i;
      P.pulse = 0.8 * Math.max(0, i);
    },
    stun(P, st, t) {
      P.limp = 0.5;
      P.a = Math.sin(t * 1.4) * 0.3;
      P.y = Math.sin(t * 1.1) * 2;
    },
    die(P, st) {
      P.limp = smooth(0, 0.6, st);
      P.a = 0.4 * smooth(0.2, 1, st);
      P.glow = 1 - smooth(0, 0.8, st);
    },
  },
  draw({ F, P, pal, t }) {
    const X = place(P.x, P.y, P.a), sq = P.pulse * (1 - P.limp);
    for (let i = 0; i < 4; i++) {
      const pts = [];
      for (let j = 0; j <= 6; j++) pts.push(X(-3 + i * 2 + Math.sin(t * 2 + i + j * 0.7) * (0.8 + j * 0.2) * (1 - P.limp * 0.5) + P.lash * j * 1.6, 2 + j * (2.6 + P.limp)));
      F.begin().tube(pts, i % 2 ? [0.6, 0.5, 0.5, 0.4, 0.3, 0.3, 0.2] : [1.2, 1.1, 1, 0.9, 0.7, 0.5, 0.3]).paint({ R: 0.8, far: i % 2, mat: () => pal.arm });
    }
    const w = 7 * (1 - 0.22 * sq) * (1 + 0.15 * P.limp), h = 6 * (1 + 0.2 * sq) * (1 - 0.35 * P.limp);
    F.begin().poly([X(-w, 2), X(-w * 0.9, -h * 0.5), X(-w * 0.5, -h * 0.95), X(0, -h), X(w * 0.5, -h * 0.95), X(w * 0.9, -h * 0.5), X(w, 2), X(w * 0.5, 1), X(0, 2.2), X(-w * 0.5, 1)]);
    F.bump(...X(-1, -h * 0.6), w * 0.5, h * 0.35, 1).paint({ R: 3, mat: () => pal.bell, lift: 0.15 * P.charge });
    for (let x = -w + 1; x < w; x += 1.8) F.set(...X(x, 1.6).map(Math.round), pal.bell[5]);
    if (pal.coral) {
      F.begin();
      for (const [x0, a, L] of [[-2.6, -2.1, 3.4], [0, -1.57, 4.4], [2.6, -1.04, 3.4]]) {
        const b = X(x0, -h * 0.9), e = [b[0] + Math.cos(a + P.a) * L, b[1] + Math.sin(a + P.a) * L], m = lerp2(b, e, 0.5);
        F.tube([b, e], [1.1, 0.5]).tube([m, [m[0] + Math.cos(a - 0.7 + P.a) * 2.6, m[1] + Math.sin(a - 0.7 + P.a) * 2.6]], [0.6, 0.35]).tube([lerp2(b, e, 0.7), [m[0] + Math.cos(a + 0.8 + P.a) * 3.2, m[1] - 1.4 + Math.sin(a + 0.8 + P.a) * 2.6]], [0.6, 0.35]);
      }
      F.paint({ R: 0.8, mat: () => pal.coral });
    }
    P.bw = w;
    P.core = X(0, -h * 0.4);
  },
  fx(p, { P, pal, t }) {
    p.glow(P.core[0], P.core[1], 7 + 4 * P.charge, pal.glow, 0.3 * P.glow);
    if (P.charge > 0.2) for (let i = 0; i < 4; i++) {
      const a = rand(Math.floor(t * 18), i) * TAU, r = 5 + rand(Math.floor(t * 18), i, 2) * 5;
      p.dot(P.core[0] + Math.cos(a) * r, P.core[1] + Math.sin(a) * r * 0.7, pal.spark, P.charge);
    }
    if (P.zap != null && P.zap < 0.25) {
      const k = P.zap / 0.25;
      for (let i = 0; i < 6; i++) p.dot(P.core[0] + 4 + i * 2.4, P.core[1] + 6 + (i % 2 ? 1.5 : -1.5), pal.spark, 1 - k);
    }
    if (pal.water) for (let i = 0; i < 3; i++) {
      const k = wrap(t * 0.5 + i / 3, 1);
      p.dot(P.x - 4 + i * 4 + Math.sin(k * 6) * 1.2, P.y - 8 - k * 12, pal.bell[5], (1 - k) * 0.5);
    }
    if (pal.pearls && P.glow > 0.2) for (let i = 0; i < 7; i++) {
      const a = t * 1.1 + (i / 7) * TAU, z = Math.sin(a), x = P.core[0] + Math.cos(a) * (P.bw + 4), y = P.core[1] + 1.5 + z * 2.6, k = (z > 0 ? 1 : 0.35) * Math.min(1, P.glow);
      p.dot(x, y, pal.bell[6], k), p.dot(x + 1, y, pal.bell[4], k), p.dot(x, y + 1, pal.bell[4], k), p.dot(x + 1, y + 1, pal.bell[3], k);
    }
  },
});

export const shoal = makeCritter({
  name: "Ghostfin Shoal", desc: "A shoal of pale ghost fish turning about each other: milling, streaming along, drawing into a ball, darting out as a spear of fish, scattering when struck, drifting dazed, scattering and fading out dead.",
  grid: [-44, -34, 92, 68], fly: true, alpha: 0.9,
  palettes: {
    ghost: { fish: R("#06101a", "#0e2232", "#1a3c50", "#2c5a72", "#468296", "#76b2c0", "#c0e8ec"), fin: R("#04080e", "#0a1420", "#122436", "#1e3a50", "#30566e", "#4e7c92", "#7aa8bc"), eye: hex("#e8fcff"), glow: hex("#76d0e0"), rim: hex("#c0e8ec"), dust: DUST },
  },
  base: () => ({ ball: 0, dart: 0, scatter: 0, gone: 0, swirl: 1 }),
  act: {
    idle(P, st, t) {
      P.swirl = 1;
    },
    move(P, st, t) {
      P.swirl = 0.4;
      P.stream = 1;
    },
    wind(P, st, t, o) {
      const u = ease.outCubic(clamp(st / o.dur));
      P.ball = u;
      P.swirl = 1 + 2 * u;
      P.x = -2 * u;
    },
    strike(P, st) {
      const { k, r } = blow(st);
      P.dart = k * (1 - r);
      P.ball = (1 - k) * (1 - r);
      P.x = lerp(-2, 0, k);
    },
    hurt(P, st) {
      P.scatter = Math.max(0, imp(st));
    },
    stun(P, st, t) {
      P.swirl = 0.2;
      P.scatter = 0.3;
      P.drift = 1;
    },
    die(P, st) {
      P.scatter = smooth(0, 0.5, st) * 2;
      P.gone = smooth(0.3, 1.1, st);
    },
  },
  draw({ F, P, pal, t }) {
    if (P.gone > 0.95) return;
    const N = 6;
    for (let i = 0; i < N; i++) {
      const ph = t * (0.8 + P.swirl) + (i * TAU) / N, orbit = (9 - 6 * P.ball) * (1 + P.scatter * 0.8), sx = rand(i, 3) - 0.5, sy = rand(i, 4) - 0.5;
      let x = Math.cos(ph) * orbit + sx * 6 * P.scatter * 2, y = Math.sin(ph * 1.3) * orbit * 0.5 + sy * 5 * P.scatter * 2 + (P.drift ? Math.sin(t + i) * 2 : 0);
      x = lerp(x, -6 + i * 4, P.dart);
      y = lerp(y, (i % 2 ? 1 : -1) * 0.8, P.dart);
      const dir = P.dart > 0.5 || P.stream ? 0 : Math.cos(ph + Math.PI / 2) > 0 ? 0 : Math.PI, X = place(P.x + x, P.y + y, dir), wag = Math.sin(t * 14 + i) * 0.8;
      F.begin().ellipse(...X(0, 0), 3, 1.5, dir).poly([X(-2.4, 0), X(-5, -1.8 + wag), X(-5, 1.8 + wag)]).paint({ R: 1, far: i % 2, mat: (xx, yy) => (Math.abs(xx - X(-4, 0)[0]) < 1.6 ? pal.fin : pal.fish) });
      F.set(...X(1.6, -0.3).map(Math.round), pal.eye);
    }
  },
  fx(p, { P, pal, t }) {
    p.glow(P.x, P.y, 10, pal.glow, 0.2 * (1 - P.gone));
    for (let i = 0; i < 3; i++) {
      const k = wrap(t * 0.6 + i / 3, 1);
      p.dot(P.x - 6 + i * 6, P.y - 4 - k * 10, pal.fish[5], (1 - k) * 0.4 * (1 - P.gone));
    }
  },
});

export const CRITTERS = { slime, toad, snake, bat, hawk, flameskull, eye, wraith, wisp, jelly, shoal };
export const critterKit = { flier, beat, blow, imp, place };

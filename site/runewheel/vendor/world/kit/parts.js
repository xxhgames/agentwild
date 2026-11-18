import { mix, lerp, clamp, rand, TAU, wrap, ease } from "./deps.js";
import { turn, tufts } from "./form.js";
import { place, skinJag } from "./humanoid.js";

const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const cellOf = (ctx) => (x, y) => ctx.Hf(x, y).map(Math.round);
export function flat(F, pts, c) {
  F.begin().poly(pts);
  const [x0, y0, x1, y1] = F.box;
  for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, c);
  F.begin();
}
const k = (ctx, key, alt = "skin") => ctx.pal[key] ?? ctx.pal[alt];

export function head(ctx, o = {}) {
  const { F, Hf, Hinv, P, pal } = ctx, cell = cellOf(ctx);
  const ear = (far) => {
    if (!o.ear) return;
    const pts = o.ear === "pointed" ? [[-0.6, -4.6], [1.0, -3], [-2.6, -7]] : [[-0.4, -4.4], [1.2, -3.4], [0.6, -2], [-0.8, -2.6]];
    F.begin().poly(pts.map(([x, y]) => Hf(x + (far ? 0.8 : 0), y - (far ? 0.4 : 0))));
    F.paint({ R: 1, far: far ? 1 : 0, mat: () => pal.skin });
  };
  ear(true);
  const ja = P.jaw * 0.6, jawPts = (o.jaw ?? [[0.4, 0], [5.0, -0.2], [5.2, 1.2], [4.0, 2.2], [0.8, 1.8]]).map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 0.8, y - 0.8]);
  if (P.jaw > 0.12) flat(F, [[1.4, -1.4], [5.6, -1.4], jawPts[1], [1.4, 0.4]].map(([x, y]) => Hf(x, y)), pal.mouth);
  F.begin().poly(jawPts.map(([x, y]) => Hf(x, y))).paint({ R: 1.2, mat: () => (o.jawKey ? pal[o.jawKey] : pal.skin) });
  F.begin().ellipse(...Hf(0.6, -4.6), 4.4 * (o.skull?.[0] ?? 1), 4.2 * (o.skull?.[1] ?? 1), P.head);
  F.poly((o.face ?? [[1.4, -6.4], [4.6, -5.8], [5.6, -4.6], [6.4, -3.2], [6.0, -2.2], [5.6, -1.4], [1.0, -1.0]]).map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4.2, -5.6), 2.2, 0.9, o.brow ?? 1, P.head).bump(...Hf(3.2, -2.2), 1.8, 1.2, 0.5, P.head);
  F.paint({ R: o.R ?? 2.4, jag: skinJag(0.03), mat: (x, y) => k(ctx, o.mat ? o.mat(...Hinv(x, y)) : "skin") });
  ear(false);
  const [ex, ey] = cell(...(o.eye ?? [3.8, -4.2]));
  F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2), F.shift(ex + 1, ey - 1, 2);
  eye(ctx, ex, ey, o.eyeKind ?? "plain");
  teeth(ctx, o.teeth, ja);
  return { eye: [ex, ey], mouth: Hf(5.6, -0.4) };
}
export function eye(ctx, ex, ey, kind = "plain") {
  const { F, P, pal } = ctx;
  if (P.eye === "shut") return F.set(ex, ey, pal.skin[1]), F.set(ex + 1, ey, pal.skin[1]);
  const lit = P.eye === "dizzy" ? mix(pal.eye, pal.skin[2], 0.5) : pal.eye;
  if (kind === "slit") for (let i = -1; i <= 2; i++) F.set(ex + i, ey, i === 0 || i === 1 ? lit : mix(lit, pal.mouth, 0.5));
  else if (kind === "hollow") F.set(ex, ey, pal.mouth), F.set(ex + 1, ey, pal.mouth), F.set(ex, ey + 1, pal.mouth), F.set(ex + 1, ey + 1, pal.mouth), F.set(ex, ey, lit);
  else if (kind === "glow") F.set(ex, ey, lit), F.set(ex + 1, ey, mix(lit, pal.glow, 0.5));
  else F.set(ex, ey, lit), F.set(ex + 1, ey, pal.mouth);
}
function teeth(ctx, kind, ja) {
  if (!kind) return;
  const { F, Hf, pal } = ctx;
  if (kind === "tusks") {
    for (const [x, y, h] of [[4.8, -0.6, 3], [2.4, -0.4, 2]]) {
      const tj = turn(x - 0.8, y + 0.8, ja), [bx, by] = Hf(tj[0] + 0.8, tj[1] - 0.8);
      for (let i = 0; i < h; i++) F.set(Math.round(bx), Math.round(by) - i, pal.tooth);
    }
    return;
  }
  for (let x = 1.8; x <= 5.2; x += 0.7) F.set(...Hf(x, -0.6).map(Math.round), Math.round(x * 1.43) % 2 || kind === "fangs" ? pal.tooth : pal.mouth);
}

export function helm(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx, cell = cellOf(ctx);
  const met = k(ctx, o.key ?? "metal");
  if (o.wings) {
    for (let f = 0; f < 5; f++) {
      const a = -2.95 + f * 0.2 + (P.open ?? 0) * 0.1, len = 11 - f * 1.6, root = Hf(-1.4, -6 + f * 0.9), tip = [root[0] + Math.cos(a) * len, root[1] + Math.sin(a) * len];
      F.begin().tube([root, lerp2(root, tip, 0.5), tip], [1.1, 0.9, 0.35]).paint({ R: 0.9, far: f % 2, mat: () => k(ctx, o.wings) });
    }
  }
  F.begin().ellipse(...Hf(0.8, -4.8), 4.9, 4.6, P.head).poly([[1.6, -6.6], [5.8, -5.4], [6.6, -2.6], [6.0, 0.6], [2.6, 1.4], [0.2, 0.6]].map(([x, y]) => Hf(x, y)));
  if (o.crest) F.poly([[-3.6, -7.2], [0.4, -10], [3.4, -8.6], [0.6, -8.2]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(0.4, -6.4), 3, 1.6, 1.2, P.head).bump(...Hf(5.2, -2.6), 1.2, 2.2, 0.6, P.head);
  F.paint({ R: 2.6, slope: 1.35, mat: (x, y) => (o.trim && Math.abs(ctx.Hinv(x, y)[1] + 1.8) < 0.7 ? k(ctx, o.trim) : met) });
  if (o.spikes) for (let i = 0; i < o.spikes; i++) {
    const a = -2.4 + i * 0.5, b = Hf(0.8 + Math.cos(a) * 4.6, -4.8 + Math.sin(a) * 4.4), tp = Hf(0.8 + Math.cos(a) * 7.6, -4.8 + Math.sin(a) * 7);
    F.begin().poly([[b[0] - 1, b[1]], tp, [b[0] + 1, b[1]]]).paint({ R: 0.8, slope: 1.4, mat: () => k(ctx, o.spikeKey ?? o.key ?? "metal") });
  }
  if (o.barnacles) for (const [x, y] of o.barnacles) {
    F.begin().ellipse(...Hf(x, y), 1.3, 1.1).paint({ R: 0.9, mat: () => k(ctx, "shell") });
    F.set(...cell(x, y - 0.4), k(ctx, "shell")[1]);
  }
  const [ex, ey] = cell(4.0, -3.6);
  for (let i = -1; i <= 2; i++) F.set(ex + i, ey, pal.mouth);
  if (P.eye !== "shut") F.set(ex + 1, ey, P.eye === "dizzy" ? mix(pal.eye, pal.mouth, 0.5) : pal.eye);
  for (const [x, y] of [[2.4, -0.4], [4, -0.2]]) F.set(...cell(x, y), met[5]);
  return { eye: [ex + 1, ey], mouth: Hf(6, 0) };
}

export function hood(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx, cell = cellOf(ctx), cl = k(ctx, o.key ?? "cloth", "skin");
  F.begin().poly([[-4.4, 2], [-5, -3.6], [-2.6, -8.6], [1.6, -9.4], [5.2, -7.2], [7, -3.4], [6.8, 0.8], [3.6, 2.6]].map(([x, y]) => Hf(x, y)));
  tufts(F, [Hf(-5, -3.6), Hf(-4.4, 2)], 1, 1, 1.6, 1.2, (x, y) => F.has(x, y), 81, 0.7, 0.3);
  F.paint({ R: 2.6, mat: () => cl, jag: skinJag(0.04) });
  flat(F, [[2.8, -6.6], [6.2, -3.6], [6, 0.4], [2.6, 0.8], [1.6, -3]].map(([x, y]) => Hf(x, y)), pal.mouth);
  for (const [x, y] of [[3, -6.8], [4.2, -6], [5.2, -4.8], [6.2, -3.2]]) F.set(...cell(x, y), cl[5]);
  const e1 = cell(4.6, -3.4), e2 = cell(3.2, -3.0);
  if (P.eye !== "shut") F.set(...e1, pal.eye), F.set(...e2, mix(pal.eye, pal.mouth, 0.4));
  return { eye: e1, mouth: Hf(5, -1) };
}

export function capHead(ctx, o = {}) {
  const { F, Hf, Hinv, P, pal } = ctx, cell = cellOf(ctx);
  const f = head(ctx, { face: [[1.6, -4.6], [4.4, -4], [5.2, -2.6], [4.8, -1], [1.2, -0.6]], skull: [0.8, 0.8], eyeKind: "glow", eye: [3.4, -2.8], teeth: null, mat: () => "skinD" });
  const sw = (P.flare ?? 0) * 0.08;
  F.begin().poly([[-6.6, -4.6], [-4.4, -9], [0.8, -11.4], [6, -10], [9.4, -6], [9, -4.4], [0, -5.4]].map(([x, y]) => Hf(x + y * sw, y)));
  F.bump(...Hf(1, -8.6), 4.4, 2.2, 1.4, P.head);
  F.paint({ R: 2.8, mat: () => k(ctx, "cap"), jag: skinJag(0.03) });
  for (let x = -5; x <= 8; x += 1.5) F.set(...cell(x, -4.9 + Math.abs(x - 1.5) * 0.04), k(ctx, "cap")[1]);
  for (const [x, y] of [[-2.4, -8.4], [1.6, -10.2], [4.6, -8.6], [6.8, -6.8], [-0.6, -7]]) F.set(...cell(x, y), k(ctx, "wart", "cap")[5]), F.set(...cell(x + 1, y), k(ctx, "wart", "cap")[4]);
  return f;
}

export function stumpHead(ctx, o = {}) {
  const { F, Hf, P, pal, t } = ctx, cell = cellOf(ctx);
  for (const [x, len, a0] of [[-1.6, 6, -2.2], [1, 7.4, -1.7], [3.4, 5, -1.2]]) {
    const b = Hf(x, -8.6), w = Math.sin(t * 2 + x) * 0.15, tip = [b[0] + Math.cos(a0 + w) * len, b[1] + Math.sin(a0 + w) * len];
    F.begin().tube([b, lerp2(b, tip, 0.5), tip], [0.6, 0.5, 0.3]).paint({ R: 0.6, mat: () => pal.skin });
    F.begin().ellipse(tip[0], tip[1], 1.6, 1, a0 + w + 0.6).ellipse(...lerp2(b, tip, 0.6).map((v, i) => v + (i ? -0.6 : 1)), 1.2, 0.8, a0 + w - 0.6).paint({ R: 0.8, mat: () => k(ctx, "leaf") });
  }
  F.begin().poly([[-3.6, 1.6], [-4.2, -4], [-3.6, -8.6], [-2, -9.6], [-0.6, -8.4], [0.8, -9.8], [2.4, -8.6], [4, -9.4], [5, -8], [5.6, -3], [6.4, -1.4], [5.6, 1.6]].map(([x, y]) => Hf(x, y)));
  F.paint({ R: 2.8, jag: (x, y) => 0.06 * (((x * 0.3 + y * 1.1) / 1.7) % 1), mat: () => pal.skin });
  for (const [x, y] of [[-1, -8.6], [1.6, -8.8], [3.6, -8.4]]) F.shift(...Hf(x, y), -2);
  for (const x of [-2.4, 0.6, 3.2]) for (let y = -7; y < 0; y += 1.4) F.shift(...Hf(x + y * 0.08, y), 1);
  const [ex, ey] = cell(3.8, -4.4);
  eye(ctx, ex, ey, "hollow");
  flat(F, [[3.2, -1.6], [5.8, -1.4], [5.4, -0.6], [3.4, -0.8]].map(([x, y]) => Hf(x, y)), pal.mouth);
  return { eye: [ex, ey], mouth: Hf(4.6, -1) };
}

export function skullHead(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx, cell = cellOf(ctx), bn = k(ctx, "bone");
  for (const [dx, far] of [[1, 1], [0, 0]]) {
    const pts = [];
    for (let i = 0; i <= 7; i++) pts.push(Hf(dx - 0.4 - i * 1.5, -6.4 - i * 1.3 + (i > 4 ? (i - 4) * 1.6 : 0)));
    F.begin().tube(pts, [1.7, 1.6, 1.4, 1.2, 0.9, 0.7, 0.5, 0.3]).paint({ R: 1, far, slope: 1.3, mat: () => bn });
  }
  const ja = 0.3 + P.jaw * 0.8, jaw = [[0, 0], [4.2, 0.4], [4.5, 1.2], [4, 2.1], [0.4, 1.9]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 1.2, y - 0.6]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => bn });
  F.begin().ellipse(...Hf(0.8, -4.4), 4.6, 4.3, P.head).poly([[1.6, -5.6], [4.8, -6.3], [5.9, -5.0], [5.6, -4.0], [6.2, -2.8], [5.9, -1.4], [5.6, -0.6], [1.2, -0.6]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4.4, -5.6), 1.8, 0.8, 0.9, P.head).paint({ R: 2.4, slope: 1.2, mat: () => bn });
  for (const [x, y] of [[3.2, -4.6], [4.2, -4.6], [3.2, -3.6], [4.2, -3.6]]) F.set(...cell(x, y), pal.mouth);
  for (const [x, y] of [[5.4, -2.6], [5.5, -1.8]]) F.set(...cell(x, y), pal.mouth);
  for (let x = 2.4; x <= 5.4; x += 0.75) F.set(...cell(x, -0.3), Math.round(x * 1.33) % 2 ? bn[6] : pal.mouth);
  const e = cell(3.7, -4.1);
  if (P.eye !== "shut") F.set(...e, pal.eye);
  return { eye: e, mouth: Hf(5.6, 0.4) };
}

export function maskHead(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx, cell = cellOf(ctx), ir = k(ctx, "iron", "metal");
  const f = head(ctx, { skull: [0.95, 0.95], teeth: "tusks", eyeKind: "slit", brow: 0.4 });
  F.begin().poly([[1.2, -7.6], [5.2, -6.8], [6.8, -4.6], [6.8, -2], [5.4, -1.2], [1.4, -1.6]].map(([x, y]) => Hf(x, y))).bump(...Hf(4, -4.4), 2, 2.4, 0.8, P.head);
  F.paint({ R: 2, slope: 1.4, mat: () => ir });
  for (const [x, y] of [[1.8, -6.8], [4.8, -6.2], [6.2, -2.4], [2, -2.2]]) F.set(...cell(x, y), ir[6]);
  const [ex, ey] = cell(3.6, -4.2);
  for (let i = -1; i <= 3; i++) F.set(ex + i, ey, i >= 0 && i <= 2 && P.eye !== "shut" ? pal.eye : pal.mouth);
  return { eye: [ex + 1, ey], mouth: f.mouth };
}

export function minerHead(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx, cell = cellOf(ctx);
  const f = head(ctx, { teeth: "grin", eyeKind: "glow", mat: (hx, hy) => (hy > -2.4 && hx > 2 ? "skinD" : "skin") });
  F.begin().ellipse(...Hf(0.6, -6.2), 5.2, 3.6, P.head).poly([[-4.6, -5], [7, -5.4], [7.4, -4.2], [-4.4, -3.8]].map(([x, y]) => Hf(x, y)));
  F.paint({ R: 2.2, mat: () => k(ctx, "leather", "cloth") });
  F.begin().ellipse(...Hf(5.2, -7.2), 1.6, 1.4).paint({ R: 1, slope: 1.4, mat: () => k(ctx, "metal") });
  F.set(...cell(6.2, -7.2), pal.eye), F.set(...cell(6.2, -6.4), pal.eye);
  for (const [x, y] of [[1.6, -7.4], [3, -7.6]]) F.set(...cell(x, y), k(ctx, "metal")[5]);
  return { ...f, lamp: Hf(6.6, -7) };
}

export function raiderHead(ctx, o = {}) {
  const { F, Hf, P, pal } = ctx;
  const f = head(ctx, { teeth: "grin", eyeKind: "glow", ear: null, mat: (hx, hy) => (hy > -1.6 && hx < 5 ? "hair" : "skin") });
  F.begin().poly([[-4.8, 1.8], [-5, -4], [-2.4, -9], [2.6, -9.2], [5.4, -6.6], [3.2, -5.6], [0.4, -4.4], [-1.4, 1.8]].map(([x, y]) => Hf(x, y)));
  tufts(F, [Hf(-5, -4), Hf(-4.8, 1.8)], 1, 1, 1.4, 1.2, (x, y) => F.has(x, y), 83, 0.7, 0.4);
  F.paint({ R: 2.2, mat: () => k(ctx, "hide", "leather"), jag: skinJag(0.05) });
  for (const [dx, far] of [[1.2, 1], [0, 0]]) {
    const pts = [[0, -8], [-1.6, -11], [-1, -13.6], [0.8, -15]].map(([x, y]) => Hf(x + dx, y));
    F.begin().tube(pts, [1.3, 1, 0.7, 0.3]).paint({ R: 0.9, far, slope: 1.3, mat: () => k(ctx, "horn", "bone") });
  }
  F.shift(...ctx.Hf(4.6, -3.4), 2);
  return f;
}

export function hagHead(ctx, o = {}) {
  const { F, Hf, P, pal, t } = ctx;
  const f = head(ctx, { face: [[1.2, -6], [4.2, -5.4], [5, -4.2], [6.2, -2.6], [5.6, -1.8], [5.2, -0.8], [4.4, 0.6], [1.2, 0.2]], teeth: null, eyeKind: "glow", mat: (hx, hy) => (hy > -2.6 && hx > 3 ? "skinD" : "skin") });
  for (let i = 0; i < 6; i++) {
    const root = Hf(-3 + i * 0.9, -7.8 + Math.abs(i - 2) * 0.4), pts = [root];
    for (let j = 1; j <= 6; j++) {
      const sw = Math.sin(t * 1.6 + i * 0.7 + j * 0.5) * 0.6 * j * 0.3;
      pts.push([pts[j - 1][0] - 0.6 + sw - (P.flare ?? 0) * 0.5, pts[j - 1][1] + 2.4]);
    }
    F.begin().tube(pts, [0.8, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]).paint({ R: 0.8, far: i % 2, mat: () => k(ctx, "hair") });
  }
  return f;
}

export function club(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 12, w = o.w ?? 2.2;
  F.begin().tube([X(-2, 0), X(len * 0.35, 0), X(len, 0)], [w * 0.5, w * 0.62, w]).ellipse(...X(len + 0.4, 0), w, w * 0.9, a);
  for (const [u, v] of [[len * 0.55, -w * 0.7], [len * 0.8, w * 0.8]]) F.ellipse(...X(u, v), w * 0.45, w * 0.45);
  F.paint({ R: 1.4, jag: skinJag(0.06), mat: () => k(ctx, o.key ?? "wood") });
  if (o.spikes) for (const [x, y] of [[len * 0.7, -w - 0.6], [len * 0.95, w + 0.6], [len + 1.8, 0]]) ctx.F.set(...X(x, y).map(Math.round), k(ctx, "iron", "metal")[5]);
  return X(len + 1, 0);
}
export function staff(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), up = o.up ?? 9, down = o.down ?? 6;
  F.begin().tube([X(-down, 0), X(up, 0)], [0.7, 0.7]).paint({ R: 0.7, mat: () => k(ctx, "wood") });
  if (o.top === "mushroom") {
    F.begin().ellipse(...X(up + 1.4, 0), 2, 3, a).paint({ R: 1.4, mat: () => k(ctx, "cap") });
    F.set(...X(up + 2, -1).map(Math.round), k(ctx, "wart", "cap")[6]);
  } else if (o.top === "crystal") {
    F.begin().poly([X(up, -1.4), X(up + 4, 0), X(up, 1.4), X(up - 1, 0)]).paint({ R: 1, slope: 1.5, mat: () => k(ctx, "crystal", "metal") });
  }
  return X(up + 2, 0);
}
export function spear(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 22, back = o.back ?? 8;
  F.begin().tube([X(-back, 0), X(len, 0)], [0.75, 0.7]).paint({ R: 0.7, mat: () => k(ctx, "wood") });
  F.begin().poly([X(len - 0.5, -1.4), X(len + 5.5, 0), X(len - 0.5, 1.4), X(len - 1.4, 0)]).paint({ R: 1, slope: 1.5, mat: () => k(ctx, "metal") });
  if (o.tassel) ctx.F.set(...X(len - 2, 1.4).map(Math.round), k(ctx, o.tassel)[4]);
  return X(len + 5, 0);
}
export function halberd(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 20, back = o.back ?? 8;
  F.begin().tube([X(-back, 0), X(len + 3, 0)], [0.75, 0.7]).paint({ R: 0.7, mat: () => k(ctx, "wood") });
  F.begin().poly([X(len - 3, -0.6), X(len - 2, -4.6), X(len + 1.6, -5.2), X(len + 1.2, -0.6)]).poly([X(len + 2.4, -0.8), X(len + 7, 0), X(len + 2.4, 0.8)]).poly([X(len - 1, 0.6), X(len - 2.4, 3.4), X(len + 0.4, 0.6)]);
  F.paint({ R: 1, slope: 1.5, mat: () => k(ctx, "metal") });
  ctx.F.set(...X(len - 0.6, -0.9).map(Math.round), k(ctx, o.trim ?? "trim", "metal")[5]);
  return X(len + 1, -4);
}
export function hook(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 9;
  F.begin().tube([X(-2, 0), X(len, 0)], [0.8, 0.8]).paint({ R: 0.8, mat: () => k(ctx, "wood") });
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, ang = -0.2 + u * 3.4;
    pts.push(X(len + 2 + Math.sin(ang) * 4.6 * (1 - u * 0.2), -Math.cos(ang) * 4.6 * (1 - u * 0.2) + 4.6));
  }
  F.begin().tube(pts, [1.4, 1.4, 1.3, 1.2, 1.1, 0.9, 0.7, 0.5, 0.3]).paint({ R: 1, slope: 1.5, mat: () => k(ctx, "iron", "metal") });
  for (let i = 1; i < 4; i++) ctx.F.set(...X(-1 - i * 1.2, (i % 2) * 0.8 + 1).map(Math.round), k(ctx, "iron", "metal")[4]);
  return pts[3];
}
export function pick(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 11;
  F.begin().tube([X(-2, 0), X(len + 1, 0)], [0.8, 0.8]).paint({ R: 0.8, mat: () => k(ctx, "wood") });
  F.begin().tube([X(len, -6), X(len + 0.6, -2), X(len + 0.6, 2), X(len - 1, 5)], [0.4, 1.2, 1.2, 0.4]).paint({ R: 1, slope: 1.5, mat: () => k(ctx, "iron", "metal") });
  return X(len - 1, 5);
}
export function lantern(ctx, at, a, o = {}) {
  const { F, P, t, pal } = ctx, sw = Math.sin(t * 2.2) * 0.25 - (P.lean - 0.1) * 0.6, L = o.chain ?? 4;
  const top = [at[0] + Math.sin(sw) * L, at[1] + Math.cos(sw) * L];
  for (let i = 1; i < L; i++) F.set(Math.round(at[0] + Math.sin(sw) * i), Math.round(at[1] + Math.cos(sw) * i), k(ctx, "metal")[3]);
  const X = place(top[0], top[1] + 3.2, -sw);
  F.begin().poly([X(-2.2, -3), X(2.2, -3), X(2.6, 2.4), X(-2.6, 2.4)]).poly([X(-1.2, -4.2), X(1.2, -4.2), X(0.6, -3), X(-0.6, -3)]).paint({ R: 1, slope: 1.4, mat: () => k(ctx, "metal") });
  flat(F, [X(-1.4, -2), X(1.4, -2), X(1.6, 1.6), X(-1.6, 1.6)], pal.glow);
  const f = 0.5 + 0.5 * Math.sin(t * 9);
  F.set(...X(0, 0).map(Math.round), pal.eye), F.set(...X(0, -1).map(Math.round), f > 0.5 ? pal.eye : pal.glow);
  for (const x of [-1.2, 1.2]) for (let y = -2; y <= 1.6; y++) F.set(...X(x, y).map(Math.round), k(ctx, "metal")[2]);
  return X(0, 0);
}
export function orbAt(ctx, at, a) {
  return [at[0] + Math.cos(a) * 2 + 0.5, at[1] - 4.5];
}
export function drawOrb(p, c, t, pal, k = 1) {
  const [cx, cy] = c, r = 2.8 + k;
  for (let y = -Math.ceil(r); y <= Math.ceil(r); y++)
    for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
      const d = Math.hypot(x, y) / r;
      if (d > 1) continue;
      const sw = Math.sin(x * 0.9 + t * 5) + Math.cos(y * 1.1 - t * 4);
      p.dot(cx + x, cy + y, d > 0.82 ? pal.orb[4] : sw > 0.8 ? pal.orb[6] : sw > -0.4 ? pal.orb[3] : pal.orb[2], d > 0.82 ? 0.95 : 0.8);
    }
  p.dot(cx - 1, cy - 1.4, pal.orb[6]);
  p.glow(cx, cy, r + 4, pal.orb[4], 0.35 * k);
}

export function crabClaw(ctx, arm, fist) {
  const { F, P } = ctx, a = Math.atan2(arm.W[1] - arm.E[1], arm.W[0] - arm.E[0]), X = place(arm.W[0], arm.W[1], a), op = 0.15 + (P.open ?? 0) * 0.75;
  const W = (u, v) => X(u * 1.7, v * 1.7), cl = k(ctx, "claw", "shell");
  F.begin().ellipse(...W(1.6, 0), 3.2, 2.4, a).poly([W(2.4, -2.2), W(8.4, -2.6), W(9.6, -1.2), W(4.6, 0.2)]);
  const low = [[3, 0.6], [8, 1.2], [9, 2.4], [3.6, 2]].map(([u, v]) => turn(u - 3, v - 0.6, op)).map(([u, v]) => W(u + 3, v + 0.6));
  F.poly(low);
  F.bump(...W(2, -0.6), 2.6, 1.6, 0.9, a);
  F.paint({ R: 2, slope: 1.3, mat: () => cl });
  for (const [u, v] of [[6, -1.6], [7.4, -1.8], [5, 1.4]]) F.set(...W(u, v).map(Math.round), cl[1]);
  return true;
}

export function drumBelly(ctx, at, r = 6) {
  const { F, T, P, t } = ctx, [cx, cy] = T(...at);
  F.begin().ellipse(cx, cy, r * 0.62, r, P.lean).bump(cx - 1, cy - 1, r * 0.5, r * 0.7, 0.6).paint({ R: 2.4, mat: () => k(ctx, "hide", "leather") });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    F.set(Math.round(cx + Math.cos(a) * r * 0.62), Math.round(cy + Math.sin(a) * r), k(ctx, "metal")[5]);
  }
  for (const [x, y] of [[0.6, -3.4], [-0.6, -1], [0.8, -0.6], [-0.4, 2.2]]) F.set(Math.round(cx + x), Math.round(cy + y), k(ctx, "mark", "eye")[5] ?? ctx.pal.eye);
}
export function furnaceDoor(ctx, at, heat = 0.5) {
  const { F, T, t } = ctx, [gx, gy] = T(...at), gw = 3.6, gh = 3.2, ir = k(ctx, "iron", "metal"), fire = ctx.pal.fire;
  F.begin().poly([[gx - gw - 1, gy - gh - 1], [gx + gw + 1, gy - gh - 1], [gx + gw + 1, gy + gh + 1], [gx - gw - 1, gy + gh + 1]]).paint({ R: 1, slope: 1.4, mat: () => ir });
  for (let y = Math.round(gy - gh); y <= Math.round(gy + gh); y++)
    for (let x = Math.round(gx - gw); x <= Math.round(gx + gw); x++) {
      if (Math.abs(((x - gx) % 2.4 + 2.4) % 2.4 - 1.2) < 0.45) F.set(x, y, ir[y < gy - 1 ? 4 : 2]);
      else {
        const f = (gy + gh - y) / (2 * gh) + Math.sin(x * 1.7 + t * 9) * 0.12 + Math.sin(y * 1.1 - t * 13) * 0.1;
        F.set(x, y, fire[clamp(Math.round(1 + (1 - f) * 3 + heat * 2), 1, 6)]);
      }
    }
  for (const [x, y] of [[-gw - 0.4, -gh - 0.4], [gw + 0.4, -gh - 0.4], [-gw - 0.4, gh + 0.4], [gw + 0.4, gh + 0.4]]) F.set(Math.round(gx + x), Math.round(gy + y), ir[6]);
  return [gx, gy];
}
export function ribHole(ctx, at, rx = 4.2, ry = 5.4) {
  const { F, T, P } = ctx, [cx, cy] = T(...at), bn = k(ctx, "bone");
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d > 1 || !F.filled(x, y)) continue;
      const ry2 = (y + 0.5 - (cy - ry) - (x + 0.5 - cx) ** 2 * 0.06) / 2.6;
      if (ry2 > 0.3 && ry2 % 1 < 0.42) F.set(x, y, bn[ry2 % 1 < 0.18 ? 5 : 3]);
      else if (d > 0.82) F.set(x, y, mix(bn[1], ctx.pal.mouth, 0.5));
      else F.set(x, y, mix(ctx.pal.mouth, ctx.pal.glow, clamp(0.7 - d) * (0.6 + (P.glow - 1) * 0.3)));
    }
  return [cx, cy];
}
export function barnacles(ctx, pts) {
  const { F, T } = ctx, sh = k(ctx, "shell");
  for (const [x, y, r = 1.1] of pts) {
    const c = T(x, y);
    F.begin().ellipse(c[0], c[1], r * 1.1, r).paint({ R: 0.9, slope: 1.3, mat: () => sh });
    F.set(Math.round(c[0]), Math.round(c[1] - r * 0.3), sh[1]);
  }
}

export function sword(ctx, at, a, o = {}) {
  const { F } = ctx, X = place(at[0], at[1], a), len = o.len ?? 13, w = o.w ?? 1;
  F.begin().tube([X(-2, 0), X(1.2, 0)], [0.65, 0.65]).ellipse(...X(-2.5, 0), 0.95, 0.95).paint({ R: 0.7, mat: () => k(ctx, "leather", "wood") });
  F.begin().tube([X(1.3, -2.2 * w), X(1.3, 2.2 * w)], [0.7, 0.7]).paint({ R: 0.8, slope: 1.4, mat: () => k(ctx, o.guard ?? "trim", "metal") });
  F.begin().poly([X(1.7, -1.1 * w), X(len, -0.8 * w), X(len + 2, 0), X(len, 0.8 * w), X(1.7, 1.1 * w)]).paint({ R: 1, slope: 1.5, mat: () => k(ctx, o.key ?? "metal") });
  for (let u = 3; u < len - 1; u += 1.6) ctx.F.shift(...X(u, 0), -1);
  return X(len + 2, 0);
}
export function shield(ctx, arm, fist, o = {}) {
  const { F } = ctx, c = [fist[0] + 2.4, fist[1] - 1], h = o.h ?? 10, w = o.w ?? 4;
  F.begin().poly([[c[0] - w, c[1] - h], [c[0] + w, c[1] - h * 0.9], [c[0] + w * 0.9, c[1] + h * 0.6], [c[0], c[1] + h], [c[0] - w * 0.9, c[1] + h * 0.6]]).bump(c[0] + 0.6, c[1] - 1, 1.4, 2.4, 1);
  F.paint({ R: 1.6, slope: 1.3, mat: (x, y) => (Math.abs(x - c[0] - w) < 0.9 || y < c[1] - h + 1.2 ? k(ctx, o.rim ?? "trim", "metal") : k(ctx, o.key ?? "shield", "metal")) });
  if (o.device) for (const [dx, dy] of o.device) ctx.F.set(Math.round(c[0] + dx), Math.round(c[1] + dy), k(ctx, o.rim ?? "trim", "metal")[6]);
}
export function cape(ctx, o = {}) {
  const { F, T, P, t, sc } = ctx, sw = Math.sin(t * 1.8) * 0.8 - (P.lean - 0.1) * 6 + (P.flare ?? 0) * 2, len = o.len ?? 22;
  const top = [T(-2.6, -17.6), T(1.4, -18.4)], hem = [[-5 + sw * 0.5, 4 - len * 0.05], [-8 + sw, len * 0.5 - 6], [-6 + sw * 1.4, len - 16], [-1 + sw * 1.2, len - 15]].map(([x, y]) => T(x * (o.w ?? 1), y));
  F.begin().poly([top[0], top[1], T(0, -10), hem[3], hem[2], hem[1], hem[0]]);
  if (o.torn) tufts(F, [hem[1], hem[2], hem[3]], 1, 2, 1.6, 1.8, (x, y) => F.has(x, y), 97, 0.8, 0.3);
  F.paint({ R: 2, far: 1, mat: () => k(ctx, o.key ?? "cape", "cloth"), jag: skinJag(0.05) });
}

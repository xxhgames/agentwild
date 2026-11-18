import { hex, mix, wrap, TAU } from "./deps.js";
import { makeHumanoid } from "./humanoid.js";
import * as P from "./parts.js";
import { turn } from "./form.js";

import { ramp } from "./ramp.js";
export { ramp };
const DUST = ["#2c2620", "#4a4036", "#76685a", "#a49480"].map(hex);
const palOf = (r, c = {}) => ({ mouth: hex("#14060a"), tooth: hex("#e8dcc0"), dust: DUST, shade: hex("#000000"), glowK: 0.4, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? ramp(...v) : ramp(v)])), ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, typeof v === "string" ? hex(v) : v])) });
const cellOf = (c) => (x, y) => c.Hf(x, y).map(Math.round);

const body = (k, o = {}) => ({ sx: k, sy: k, hipY: 22 * k, thigh: 10 * k, shin: 9.8 * k, ankle: 1.4 * k, upper: 8 * k, fore: 7.6 * k, hs: Math.min(1, k * 1.12), ...o });
const limbs = (k, o = {}) => ({ thigh: [3 * k, 2.3 * k], shin: [2.2 * k, 1.7 * k], upper: [2.4 * k, 1.9 * k], fore: [2 * k, 1.6 * k], fist: 1.9 * k, foot: 1.1 * k, ...o });

function rustedSkull(c) {
  const { F, Hf, P: Q, pal } = c, cell = cellOf(c), bn = pal.bone;
  const ja = 0.25 + Q.jaw * 0.8, jaw = [[0, 0], [4.2, 0.4], [4.5, 1.2], [4, 2.1], [0.4, 1.9]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 1.2, y - 0.6]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => bn });
  F.begin().ellipse(...Hf(0.8, -4.4), 4.4, 4.2, Q.head).poly([[1.6, -5.6], [4.8, -6.1], [5.8, -4.9], [5.5, -3.9], [6.1, -2.8], [5.8, -1.4], [5.5, -0.6], [1.2, -0.6]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4.4, -5.6), 1.8, 0.8, 0.9, Q.head).paint({ R: 2.2, slope: 1.2, mat: () => bn });
  for (const [x, y] of [[3.2, -4.4], [4.2, -4.4], [3.2, -3.5], [4.2, -3.5]]) F.set(...cell(x, y), pal.mouth);
  for (const [x, y] of [[5.4, -2.6], [5.5, -1.8]]) F.set(...cell(x, y), pal.mouth);
  for (let x = 2.4; x <= 5.4; x += 0.75) F.set(...cell(x, -0.3), Math.round(x * 1.33) % 2 ? bn[6] : pal.mouth);
  F.begin().poly([[-3.4, -4.8], [-4, -6.6], [-2.4, -8.6], [1, -9.3], [4.2, -8.3], [5.6, -6.6], [5, -6.1], [1.6, -6.8], [-1.6, -5.8], [-2.4, -4.4]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(0.6, -7.6), 2.6, 1.4, 1.1, Q.head).paint({ R: 2, slope: 1.35, mat: (x, y) => (Math.abs(c.Hinv(x, y)[1] + 6.2) < 0.6 ? pal.rust : pal.metal) });
  for (const [x, y] of [[1.2, -8.8], [1.6, -7.8], [1.2, -7], [2.6, -8.4]]) F.set(...cell(x, y), pal.metal[1]);
  for (const [x, y] of [[-2.4, -6], [3.6, -7.4], [-1, -8]]) F.set(...cell(x, y), pal.rust[3]);
  const e = cell(3.7, -3.9);
  if (Q.eye !== "shut") F.set(...e, pal.eye), F.set(e[0] + 1, e[1], mix(pal.eye, pal.mouth, 0.5));
  return { eye: e, mouth: Hf(5.6, 0.4) };
}
const BONE = ["#120e0c", "#2a221c", "#463a2e", "#6a5a46", "#968466", "#c4b28e", "#ece0c0"].map(hex), GAP = ["#050404", "#0a0808", "#100c0b", "#16110f", "#1c1613", "#221a16", "#28201a"].map(hex);
const skeleton = makeHumanoid({
  name: "Skeleton", desc: "A soldier's bones in the half of a rusted helm, a burning eye in its socket, a notched sword; it falls apart where it stands.",
  body: body(0.8, { sx: 0.62, lean: 0.14, hunch: 1.1, undead: true, neckLen: 2.4 }),
  limb: limbs(0.8, { thigh: [1.25, 0.95], shin: [0.95, 0.8], upper: [1, 0.85], fore: [0.85, 0.75], fist: 1.1, foot: 0.85 }),
  attack: "swing", weapon: { rest: 1.15, draw: (c, at, a) => P.sword(c, at, a, { len: 11, key: "metal", guard: "rust" }) },
  palettes: { wilds: palOf({ metal: "#6a6e78", rust: "#8a4a26", leather: "#4a3020" }, { skin: BONE, bone: BONE, gap: GAP, eye: "#ff4a3a", glow: "#ff3a2a", glowK: 0.55, mouth: "#140e0c", rim: "#f4ecd8" }) },
  torsoMat: (ux, uy) => (Math.abs(ux + 2.4) < 0.75 || uy > -2.6 ? "bone" : uy < -7.6 && wrap((uy + 16.4) / 1.7, 1) < 0.5 ? "bone" : "gap"),
  armMat: () => "bone", legMat: () => "bone",
  head: (c) => rustedSkull(c),
  sig: { name: "rattle", D: 1.6, pose: (Q, st, t) => ((Q.x = Math.sin(t * 40) * 0.5), (Q.head = 0.3 * Math.sin(t * 9) - 0.2), (Q.jaw = 0.5 + 0.4 * Math.sin(t * 30))) },
});

const zombie = makeHumanoid({
  name: "Zombie", desc: "A dead farmhand in a rotten shirt, mottled green, one red eye, reaching before it as it lurches in; it tears with its hands.",
  body: body(0.82, { sx: 0.86, lean: 0.36, hunch: 1.7, undead: true, neckLen: 1.6 }),
  limb: limbs(0.82),
  attack: "hook", weapon: null, rest: { n: [7, 5], f: [5, 6] },
  palettes: { wilds: palOf({ skin: "#7fae5c", skinD: "#5e8a44", cloth: "#5a6b8c", pants: "#4a3f35", hair: "#2e4a24" }, { eye: "#c8203a", glow: "#ff2a3a", glowK: 0.45, mouth: "#1a0a0a", rim: "#c8e0a0" }) },
  torsoMat: (ux, uy) => (uy > -2 ? "pants" : (Math.floor(ux * 1.7 + 9) * 7 + Math.floor(uy * 1.3 + 40) * 3) % 9 === 0 ? "skinD" : "cloth"),
  legMat: (u) => (u < 0.78 ? "pants" : "skinD"),
  armMat: (u) => (u < 0.3 ? "cloth" : "skin"),
  head: (c) => P.head(c, { teeth: "grin", eyeKind: "glow", ear: "round", mat: (hx, hy) => (hy < -6.6 || (hx < 0 && hy < -3) ? "hair" : hx > 4 && hy > -2.4 ? "skinD" : "skin") }),
  torso(c) {
    for (const [x, y] of [[3, -11], [3.4, -10], [2.6, -9.2], [3.2, -8.4]]) c.F.set(...c.T(x, y).map(Math.round), c.pal.skinD[1]);
    for (const [x, y] of [[-1.6, -14], [-2, -13], [0, -6]]) c.F.shift(...c.T(x, y).map(Math.round), -2);
  },
  sig: { name: "moan", D: 2, pose: (Q, st, t) => ((Q.head = -0.4 + 0.1 * Math.sin(t * 3)), (Q.jaw = 0.7), (Q.hand.n = [8, 3]), (Q.hand.f = [6, 4])) },
});

const vampHead = (c) => {
  const f = P.head(c, { teeth: "fangs", eyeKind: "glow", ear: "pointed", face: [[1.4, -6.4], [4.6, -5.8], [5.4, -4.6], [6.4, -3.4], [5.8, -2.4], [5.4, -1.2], [4.2, 0.2], [1.0, -0.6]], mat: (hx, hy) => (hy < -6.8 || (hx < 1.2 && hy < -1.6) ? "hair" : "skin") });
  const { F, Hf } = c;
  F.begin().poly([[-4.6, -2.4], [-5.2, -6], [-3.6, -8.8], [0.6, -9.6], [3.6, -8.4], [2, -7.2], [-0.6, -6.6], [-2.8, -3]].map(([x, y]) => Hf(x, y))).paint({ R: 1.8, mat: () => c.pal.hair });
  return f;
};
const vampire = makeHumanoid({
  name: "Vampire", desc: "A tall pale gentleman of the night in a black coat, a white cravat and a high collar lined red, a cape to his heels; he rakes with long nails and drinks.",
  body: body(0.84, { sx: 0.8, lean: 0.06, hunch: 0.7, neckLen: 2.2 }),
  limb: limbs(0.84, { thigh: [2.2, 1.7], shin: [1.7, 1.3], upper: [1.9, 1.5], fore: [1.6, 1.3], fist: 1.4 }),
  attack: "hook", weapon: null, rest: { n: [3, 14], f: [-1, 14.6] },
  palettes: { wilds: palOf({ skin: ["#e8dcd8", 5], coat: "#2a2232", lining: "#a8182e", hair: "#1c1622", cape: "#3a1018", cravat: ["#e8e2dc", 5] }, { eye: "#ff2a3a", glow: "#ff2040", glowK: 0.6, mouth: "#2a0410", tooth: "#f4efe0", rim: "#c8a8b0" }) },
  torsoMat: (ux, uy) => (uy > -2 ? "coat" : Math.abs(ux - 2.4) < 0.9 && uy < -12 ? "cravat" : Math.abs(ux - 3.6) < 0.5 && uy < -6 ? "lining" : "coat"),
  legMat: () => "coat", armMat: (u) => (u < 0.85 ? "coat" : "skin"),
  back: (c) => P.cape(c, { key: "cape", len: 26, torn: true }),
  torso(c) {
    const { F, T, pal } = c;
    F.begin().poly([T(-3.6, -16.4), T(-4.4, -22), T(-1.6, -19.6), T(0, -17.2)]).paint({ R: 1, mat: () => pal.coat });
    for (const [x, y] of [[-3, -19], [-2.6, -18]]) F.set(...T(x, y).map(Math.round), pal.lining[4]);
  },
  head: vampHead,
  sig: { name: "spread", D: 1.8, pose: (Q, st, t) => ((Q.hand.n = [9, -2]), (Q.hand.f = [-7, -2]), (Q.head = -0.25), (Q.flare = 1.4), (Q.jaw = 0.5)) },
});

const lichHead = (c) => {
  const { F, Hf, P: Q, pal } = c, cell = cellOf(c);
  F.begin().poly([[-4.8, 2.4], [-5.4, -3.6], [-3, -8.6], [1.4, -9.4], [3.4, -8.6], [1.4, -6], [-1.4, -2.4], [-1.6, 2.6]].map(([x, y]) => Hf(x, y))).paint({ R: 2.4, mat: () => pal.cloth });
  const f = rustedFace(c);
  F.begin().poly([[-1.2, -8], [5, -7.4], [5.2, -9], [4.2, -11.4], [3.2, -9.4], [1.8, -12], [0.6, -9.6], [-0.4, -11.4], [-1.4, -9.2]].map(([x, y]) => Hf(x, y))).paint({ R: 1, slope: 1.4, mat: () => pal.trim });
  F.set(...cell(2, -8.8), pal.eye), F.set(...cell(2.4, -8.8), mix(pal.eye, pal.trim[5], 0.5));
  return f;
};
function rustedFace(c) {
  const { F, Hf, P: Q, pal } = c, cell = cellOf(c), bn = pal.bone;
  const ja = 0.2 + Q.jaw * 0.8, jaw = [[0, 0], [4.2, 0.4], [4.5, 1.2], [4, 2.1], [0.4, 1.9]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 1.2, y - 0.6]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => bn });
  F.begin().ellipse(...Hf(1.2, -4.4), 3.8, 3.8, Q.head).poly([[1.6, -5.6], [4.8, -6.1], [5.8, -4.9], [5.5, -3.9], [6.1, -2.8], [5.8, -1.4], [5.5, -0.6], [1.2, -0.6]].map(([x, y]) => Hf(x, y)));
  F.paint({ R: 2, slope: 1.2, mat: () => bn });
  for (const [x, y] of [[3.2, -4.4], [4.2, -4.4], [3.2, -3.5], [4.2, -3.5], [5.4, -2.4]]) F.set(...cell(x, y), pal.mouth);
  for (let x = 2.4; x <= 5.4; x += 0.75) F.set(...cell(x, -0.3), Math.round(x * 1.33) % 2 ? bn[6] : pal.mouth);
  const e = cell(3.7, -3.9);
  if (Q.eye !== "shut") F.set(...e, pal.eye), F.set(e[0] + 1, e[1], mix(pal.eye, pal.mouth, 0.4));
  return { eye: e, mouth: Hf(5.6, 0.4) };
}
const lich = makeHumanoid({
  name: "Lich", desc: "A dead sorcerer adrift above the ground in a violet robe worked with gold, a crown on its hooded skull, a staff with a cold stone; it throws lances of ice.",
  body: body(0.86, { sx: 0.84, lean: 0.08, hunch: 1.2, float: { hover: 5 }, robe: { len: 18, flare: 1.3 }, undead: true }),
  limb: limbs(0.86, { upper: [1.8, 1.5], fore: [1.5, 1.2], fist: 1.2 }),
  attack: "cast", weapon: { rest: 1.45, draw: (c, at, a) => P.staff(c, at, a, { up: 10, down: 8, top: "crystal" }) }, rest: { n: [5, 8], f: [-1, 12] },
  palettes: { wilds: palOf({ skin: ["#c8c2ac", 5], bone: ["#c8c2ac", 5], cloth: "#3a2a5a", trim: ["#e8c547", 4], wood: "#4a3a2a", crystal: ["#7fe3ff", 4] }, { eye: "#9ff0ff", glow: "#7fe3ff", glowK: 0.7, mouth: "#0c0a14", rim: "#b48cff" }) },
  torsoMat: (ux, uy) => (Math.abs(ux - 1.4) < 0.6 ? "trim" : "cloth"),
  robeMat: (x, y, c) => (Math.abs(c.from(x, y)[0] - 1.4) < 0.7 ? "trim" : "cloth"),
  armMat: (u) => (u < 0.86 ? "cloth" : "bone"),
  head: lichHead,
  sig: { name: "chant", D: 2.4, pose: (Q, st, t) => ((Q.hand.n = [3, -4]), (Q.hand.f = [1, -4]), (Q.head = -0.3), (Q.glow = 2), (Q.charge = 0.6 + 0.4 * Math.sin(t * 4))) },
  fx(p, c) {
    for (let i = 0; i < 5; i++) { const k = wrap(c.t * 0.45 + i * 0.2, 1), [x, y] = c.T(-4 + i * 2, 6); p.dot(x + Math.sin(k * 6 + i) * 2, y - k * 26, c.pal.eye, (1 - k) * 0.55); }
    p.glow(c.tip[0], c.tip[1], 6 + 3 * (c.P.charge ?? 0), c.pal.glow, 0.5);
  },
});

const imp = makeHumanoid({
  name: "Imp", desc: "A small red devil, wiry and hunched, horns and a grin full of teeth, bat wings and a whip of a tail; it claws and throws fire.",
  body: body(0.62, { sx: 0.7, lean: 0.3, hunch: 1.5, hs: 0.84 }),
  limb: limbs(0.62, { thigh: [1.9, 1.4], shin: [1.4, 1.1] }),
  attack: "cast", weapon: null, rest: { n: [5, 9], f: [3, 10] },
  palettes: { wilds: palOf({ skin: "#d4382e", skinD: "#8a1e18", wing: "#6a1a14", horn: ["#f4e6c8", 5], claw: "#3a1010" }, { eye: "#f2c94c", glow: "#ffb02e", glowK: 0.6, mouth: "#2a0606", tooth: "#f4efe0", rim: "#ffb070" }) },
  torsoMat: (ux, uy) => (uy > -1.4 ? "skinD" : (Math.abs(ux + 0.6) < 0.5 || Math.abs(ux - 2.6) < 0.5) && uy > -11 ? "skinD" : "skin"),
  legMat: (u) => (u < 0.55 ? "skin" : "skinD"),
  head(c) {
    const f = P.head(c, { teeth: "grin", eyeKind: "glow", ear: "pointed", brow: 1.4 });
    for (const [dx, far] of [[1, 1], [0, 0]]) {
      const pts = [[0.6, -7.6], [-0.4, -10], [-2, -11.6], [-3.6, -11.8]].map(([x, y]) => c.Hf(x + dx, y));
      c.F.begin().tube(pts, [1.1, 0.8, 0.5, 0.25]).paint({ R: 0.8, far, slope: 1.3, mat: () => c.pal.horn });
    }
    return f;
  },
  back(c) {
    const { F, T, t, P: Q, pal } = c, beat = Math.sin(t * 9) * 0.35 + (Q.flare ?? 0) * 0.3, root = T(-2.4, -14);
    for (const far of [1, 0]) {
      const a = -2.2 - beat + (far ? 0.25 : 0), L1 = 7, tip = [root[0] + Math.cos(a) * L1, root[1] + Math.sin(a) * L1], t2 = [tip[0] - 6, tip[1] + 4 + beat * 3], t3 = [root[0] - 7, root[1] + 7];
      F.begin().poly([root, tip, [tip[0] - 2.4, tip[1] + 3.6], t2, [t2[0] + 1, t2[1] + 2.6], t3, [root[0] - 1, root[1] + 3]]).paint({ R: 1.2, far, mat: () => pal.wing });
      F.begin().tube([root, tip, t2], [0.7, 0.5, 0.3]).paint({ R: 0.6, far, mat: () => pal.skinD });
    }
    const tb = T(-3.4, 1), pts = [tb];
    for (let i = 1; i <= 8; i++) { const a = 2.6 + i * 0.14 + Math.sin(t * 4 - i * 0.6) * 0.25; pts.push([pts[i - 1][0] + Math.cos(a) * 1.6, pts[i - 1][1] + Math.sin(a) * 1.6 - i * 0.25]); }
    F.begin().tube(pts, pts.map((_, i) => 0.8 - i * 0.05)).paint({ R: 0.7, mat: () => pal.skinD });
    const e = pts[8]; F.begin().poly([[e[0] - 1.6, e[1] - 0.6], [e[0] + 0.4, e[1] - 2.2], [e[0] + 0.8, e[1] + 0.8]]).paint({ R: 0.6, mat: () => pal.skinD });
  },
  fx(p, c) {
    if (c.state === "wind" || c.state === "strike") for (let i = 0; i < 4; i++) { const k = wrap(c.t * 2 + i * 0.25, 1), [x, y] = c.arms?.n?.fist ?? c.T(6, -6); p.dot(x + Math.sin(i * 3 + k * 5), y - k * 8, k < 0.4 ? hex("#ffe08a") : hex("#ff7a2a"), 1 - k); }
  },
  sig: { name: "cackle", D: 1.6, pose: (Q, st, t) => ((Q.y += Math.abs(Math.sin(t * 9)) * -1.2), (Q.jaw = 0.4 + 0.3 * Math.sin(t * 28)), (Q.head = -0.3), (Q.flare = 1)) },
});

const dryad = makeHumanoid({
  name: "Dryad", desc: "An old tree woken and walking, bark for skin and leaves at its shoulders, a stump of a head with a hollow amber eye; it swings a branch like a club.",
  body: body(1.08, { sx: 1.3, gut: 0.3, lean: 0.12, hunch: 1.1, hs: 1, neckLen: 1 }),
  limb: limbs(1.08, { thigh: [3.6, 2.8], shin: [2.8, 2.4], upper: [2.8, 2.2], fore: [2.4, 2], fist: 2.2, foot: 1.6 }),
  attack: "slam", weapon: { rest: 1.1, draw: (c, at, a) => P.club(c, at, a, { len: 15, w: 2.8, key: "wood" }) },
  palettes: { wilds: palOf({ skin: "#6b4a2e", wood: "#5a3e24", leaf: "#5c9a42", moss: "#3e7a34" }, { eye: "#ffc85a", glow: "#ffb030", glowK: 0.55, mouth: "#140a04", rim: "#c8e0a0" }) },
  torsoMat: (ux, uy) => (uy < -15.4 ? "leaf" : uy < -13.8 && (Math.floor(ux * 1.3 + 9) % 3) ? "moss" : "skin"),
  armMat: (u) => (u < 0.22 ? "leaf" : "skin"),
  torso(c) {
    for (const x of [-3, -1, 1.2, 3.4]) for (let y = -14; y < 0; y += 1.2) c.F.shift(...c.T(x * 1.3 + y * 0.06, y).map(Math.round), -1);
    for (const [x, y] of [[2.4, -9], [3, -9], [2.4, -8.2]]) c.F.set(...c.T(x * 1.3, y).map(Math.round), c.pal.skin[1]);
  },
  head: (c) => P.stumpHead(c),
  sig: { name: "creak", D: 2, pose: (Q, st, t) => ((Q.head = 0.2 * Math.sin(t * 2)), (Q.hand.n = [6, 2]), (Q.hand.f = [-5, 2])) },
});

const blockHead = (c) => {
  const { F, Hf, P: Q, pal } = c, cell = cellOf(c);
  F.begin().poly([[-3.4, 0.6], [-3.8, -6.4], [-2, -8.6], [4.6, -8.4], [6.4, -6], [6.4, -0.8], [4, 1.2]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(2, -6), 3, 1.4, 1.2, Q.head).paint({ R: 2.2, slope: 1.25, mat: (x, y) => (c.Hinv(x, y)[1] < -7.4 ? pal.moss : pal.skin) });
  for (let x = -2.6; x <= 5.4; x += 1) F.shift(...cell(x, -3.4), -2);
  const [ex, ey] = cell(4, -4.8);
  F.set(ex - 1, ey, pal.mouth), F.set(ex + 1, ey, pal.mouth);
  if (Q.eye !== "shut") F.set(ex, ey, pal.eye);
  for (const [x, y] of [[0, -8.6], [1.6, -8.8], [3, -8.6]]) F.set(...cell(x, y), pal.moss[5]);
  return { eye: [ex, ey], mouth: Hf(5, -1) };
};
let golemRune = [0, 0];
const golem = makeHumanoid({
  name: "Golem", desc: "A giant of laid stone blocks, moss on its shoulders and brow, a rune burning cold in its chest; slow, heavy, it brings both fists down.",
  body: body(1.08, { sx: 1.62, gut: 0.4, lean: 0.08, hunch: 0.7, undead: true, neckLen: 0.5, hs: 0.95 }),
  limb: limbs(1.08, { thigh: [4.4, 3.6], shin: [3.6, 3.1], upper: [3.8, 3.3], fore: [3.6, 3.3], fist: 3.2, foot: 1.8 }),
  attack: "slam", weapon: null, rest: { n: [5.6, 14], f: [2.4, 14.6] },
  palettes: { wilds: palOf({ skin: "#8d8a82", stone: "#a8a59c", moss: "#5c8a3a" }, { eye: "#9ff0ff", glow: "#7fe3ff", glowK: 0.6, mouth: "#16161a", rim: "#d8d8d0" }) },
  torsoMat: (ux, uy) => (uy < -16 && Math.abs(ux) > 1.5 ? "moss" : (Math.floor(ux / 2.4 + 10) + Math.floor(uy / 2.6 + 10)) % 2 ? "stone" : "skin"),
  armMat: (u) => (u < 0.18 ? "moss" : u > 0.45 && u < 0.52 ? "stone" : "skin"),
  legMat: (u) => (u > 0.45 && u < 0.52 ? "stone" : "skin"),
  torso(c) {
    for (let y = -16; y <= -1; y += 2.6) for (let x = -4; x <= 6; x += 1) c.F.shift(...c.T(x * 1.62, y).map(Math.round), -1);
    const r = c.T(2.6 * 1.62, -10).map(Math.round);
    golemRune = r;
    for (const [dx, dy] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [1, -2], [-1, 2]]) c.F.set(r[0] + dx, r[1] + dy, c.pal.eye);
  },
  head: blockHead,
  fx(p, c) { p.glow(golemRune[0], golemRune[1], 6, c.pal.glow, 0.35 * (c.P.glow ?? 1)); },
});

const ghost = makeHumanoid({
  name: "Ghost", desc: "A drowned soul in a pale shroud, the hood empty but for two cold eyes, the hem in tatters trailing off into mist; long thin hands that rake.",
  body: body(0.86, { sx: 0.66, lean: 0.24, hunch: 1.7, float: { hover: 8 }, robe: { len: 19, flare: 2.1 }, undead: true }),
  limb: limbs(0.86, { upper: [1.3, 1.05], fore: [1.05, 0.8], fist: 0.95 }),
  attack: "hook", weapon: null, rest: { n: [6, 6], f: [3, 8] },
  palettes: { wilds: palOf({ skin: ["#cfe4ff", 5], cloth: ["#b8d0f0", 4], hood: ["#9fbce8", 4] }, { eye: "#e8ffff", glow: "#7fe3ff", glowK: 0.75, mouth: "#0a1a2c", rim: "#e8f6ff" }) },
  torsoMat: () => "cloth", robeMat: () => "cloth", armMat: (u) => (u < 0.7 ? "cloth" : "skin"),
  head: (c) => P.hood(c, { key: "hood" }),
  back(c) {
    const { F, T, t, pal } = c;
    for (let i = 0; i < 4; i++) {
      const root = T(-3 + i * 1.4, 10 + i * 1.6), pts = [root];
      for (let j = 1; j <= 5; j++) pts.push([pts[j - 1][0] - 2.2, pts[j - 1][1] + 0.4 + Math.sin(t * 3.2 + i * 1.3 - j * 0.9) * 1.1]);
      F.begin().tube(pts, [1.6, 1.4, 1.1, 0.8, 0.5, 0.25]).paint({ R: 1, far: 1, mat: () => pal.hood });
    }
  },
  fx(p, c) {
    for (let i = 0; i < 6; i++) { const k = wrap(c.t * 0.6 + i / 6, 1), [x, y] = c.T(-6 + i * 2.2, 10); p.dot(x - k * 6 + Math.sin(k * 7 + i) * 1.5, y - k * 14, c.pal.skin[5], (1 - k) * 0.5); }
    p.glow(...(c.face?.eye ?? c.T(4, -22)), 5, c.pal.glow, 0.35);
  },
  sig: { name: "wail", D: 2.2, pose: (Q, st, t) => ((Q.head = -0.5), (Q.jaw = 1), (Q.hand.n = [6, -6]), (Q.hand.f = [-4, -6]), (Q.flare = 1.6 + 0.4 * Math.sin(t * 6))) },
});

export const KINDS = {
  skeleton: { fx: skeleton.fx, palette: "wilds", height: 40, roar: ["rattle", 1.6] },
  zombie: { fx: zombie.fx, palette: "wilds", height: 40, roar: ["moan", 2], speed: 110 },
  vampire: { fx: vampire.fx, palette: "wilds", height: 42, roar: ["spread", 1.8] },
  lich: { fx: lich.fx, palette: "wilds", height: 46, roar: ["chant", 2.4], fly: true },
  imp: { fx: imp.fx, palette: "wilds", height: 30, roar: ["cackle", 1.6], speed: 170 },
  dryad: { fx: dryad.fx, palette: "wilds", height: 58, roar: ["creak", 2], land: true, speed: 110, box: [150, 120, 70, 108] },
  golem: { fx: golem.fx, palette: "wilds", height: 56, roar: ["phase", 1.6], land: true, speed: 100, box: [150, 120, 70, 108] },
  ghost: { fx: ghost.fx, palette: "wilds", height: 44, roar: ["wail", 2.2], fly: true, alpha: 0.86 },
};
export const BODIES = { skeleton, zombie, vampire, lich, imp, dryad, golem, ghost };

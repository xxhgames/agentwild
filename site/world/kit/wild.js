import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, spline, turn, tufts, puff, inPoly } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed, quadRig } from "./rig.js";
import { ramp } from "./ramp.js";

const R = (...c) => c.map(hex);
const bone = R("#1a1610", "#3a3428", "#5e5644", "#8a8064", "#b4aa88", "#d8d0b0", "#f4eed8");
export const PALETTES = {
  tiger: {
    wilds: { fur: ramp("#c4622a", 4), dark: ramp("#2a1a14", 4), pale: ramp("#d8ccbc", 4), skin: ramp("#a85a50", 4), tusk: bone, eye: hex("#f2d24c"), glow: hex("#ffb030"), glowK: 0.4, mouth: hex("#3a0a0e"), gum: hex("#7a2a30"), tooth: hex("#f4efe0"), rim: hex("#ffd8a0"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
  },
  deer: {
    wilds: { fur: ramp("#a46a32", 4), dark: ramp("#56381e", 4), pale: ramp("#e0d2b0", 5), skin: R("#060404", "#0e0a0a", "#181212", "#221a1a", "#2e2424", "#3c3030", "#4c3e3e"), hoof: R("#040304", "#0a0808", "#141010", "#1e1818", "#2a2222", "#382e2c", "#4a3e3a"), tusk: ramp("#d8caa6", 5), eye: hex("#1a1010"), glow: hex("#ffd890"), glowK: 0, mouth: hex("#1a0608"), rim: hex("#f0d8a8"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
  },
  hare: {
    wilds: { fur: ramp("#b09670", 4), dark: ramp("#5a4834", 4), pale: ramp("#e6e0d4", 5), skin: ramp("#d08686", 4), hoof: R("#0c0a08", "#1a1410", "#2a2018", "#3a2e22", "#4c3c2c", "#5e4c38", "#725e46"), tusk: bone, eye: hex("#1a1010"), glow: hex("#ffd890"), glowK: 0, mouth: hex("#1a0608"), rim: hex("#f0e0c0"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
  },
  beaver: {
    wilds: { fur: ramp("#7a4c2c", 4), dark: ramp("#3e342c", 4), pale: ramp("#a87c56", 4), skin: R("#060404", "#0e0a0a", "#181212", "#221a1a", "#2e2424", "#3c3030", "#4c3e3e"), hoof: R("#08060a", "#120e10", "#1e1818", "#2a2220", "#38302a", "#463c34", "#564a40"), tusk: ramp("#e8902c", 4), eye: hex("#1a1010"), glow: hex("#ffd890"), glowK: 0, mouth: hex("#1a0608"), rim: hex("#e0b888"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
  },
  boar: {
    wild: { fur: R("#0c0806", "#1a120e", "#2a1e16", "#3e2c20", "#56402c", "#74583a", "#987650"), dark: R("#060404", "#0e0a08", "#18120e", "#221a14", "#2e241c", "#3c3024", "#4c3e2e"), skin: R("#140a0a", "#2a1414", "#462222", "#643430", "#864a42", "#a8665a", "#c88a7a"), hoof: R("#040304", "#0a0808", "#141010", "#1e1818", "#2a2222", "#382e2c", "#4a3e3a"), tusk: bone, eye: hex("#ffcc66"), glow: hex("#ff9a30"), glowK: 0.3, mouth: hex("#1a0608"), rim: hex("#c8a878"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
    iron: { fur: R("#08080a", "#121216", "#1e1e24", "#2c2e36", "#3e424c", "#565c66", "#767e88"), dark: R("#040406", "#0a0a0e", "#121218", "#1a1c22", "#24262e", "#30343c", "#3e444e"), skin: R("#100a0e", "#201418", "#341e24", "#4a2a32", "#643a42", "#824e56", "#a46670"), hoof: R("#030304", "#08080a", "#101014", "#18181e", "#22222a", "#2e2e38", "#3c3c48"), tusk: R("#1a1c20", "#3a3e44", "#5e646c", "#8a9098", "#b4bac0", "#d8dce0", "#f8faff"), eye: hex("#ff5030"), glow: hex("#ff2010"), glowK: 0.45, mouth: hex("#140608"), rim: hex("#a8b4c8"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
    ember: { fur: R("#080404", "#120808", "#1c0c0a", "#28120e", "#361812", "#462016", "#5a2a1a"), dark: R("#2a0a04", "#4a1606", "#7a2808", "#b0440c", "#e07018", "#ffa83a", "#ffe08a"), skin: R("#100404", "#200806", "#320c08", "#48120a", "#60180c", "#7c200e", "#9c2a12"), hoof: R("#030202", "#080404", "#0e0706", "#160a08", "#1e0e0a", "#28120c", "#34180e"), tusk: R("#1a1410", "#2e2620", "#4a3e34", "#6a5a4a", "#8e7c66", "#b4a084", "#d8c8a8"), eye: hex("#ffe060"), glow: hex("#ff6a10"), glowK: 0.7, mouth: hex("#3a0802"), rim: hex("#ff8a3a"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060"), shade: hex("#000000"), embers: true },
    frost: { fur: R("#070b16", "#121c2e", "#22344c", "#3a5272", "#5c7c9e", "#94b4d0", "#e0f0fa"), dark: R("#05080f", "#0b1220", "#142036", "#1e304c", "#2b4464", "#3e5c80", "#5c7ea2"), skin: R("#0e0a16", "#1c1428", "#2e2040", "#443058", "#5e4476", "#7c5e98", "#a284c0"), hoof: R("#04060c", "#0a0e18", "#121a28", "#1c2638", "#28364c", "#384a64", "#4e6280"), tusk: R("#16202a", "#304050", "#506478", "#7890a4", "#a4bccc", "#d0e2ee", "#f4fbff"), eye: hex("#a8f8ff"), glow: hex("#6fd4f4"), glowK: 0.55, mouth: hex("#080a14"), rim: hex("#9fe8ff"), dust: R("#3a4a60", "#6a82a0", "#a8bed6", "#e4f0fa"), shade: hex("#02060e"), breath: true },
  },
  ram: {
    storm: { fur: R("#1e2230", "#2c3244", "#3c4458", "#505a70", "#68748a", "#8a96aa", "#b8c2d0"), dark: R("#0a0a10", "#14141c", "#20202a", "#2c2c38", "#3a3a48", "#4a4a5a", "#5e5e70"), skin: R("#08080c", "#121218", "#1c1c24", "#282832", "#363642", "#484858", "#5e5e70"), hoof: R("#040304", "#0a0808", "#141010", "#1e1818", "#2a2222", "#382e2c", "#4a3e3a"), tusk: R("#141008", "#2c2416", "#4a3e26", "#6e5e3c", "#968458", "#bca97a", "#e0d0a4"), eye: hex("#ffd84a"), glow: hex("#8fd6ff"), glowK: 0.4, mouth: hex("#14060a"), rim: hex("#8fd6ff"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000"), sparks: true },
    snow: { fur: R("#3a4250", "#58606e", "#7a828e", "#a0a8b0", "#c4cad0", "#e0e4e8", "#fafcfe"), dark: R("#0c0c10", "#18181e", "#26262e", "#363640", "#484852", "#5c5c68", "#727280"), skin: R("#100c0c", "#201818", "#302424", "#443434", "#5a4646", "#725a5a", "#8e7272"), hoof: R("#040304", "#0a0808", "#141010", "#1e1818", "#2a2222", "#382e2c", "#4a3e3a"), tusk: R("#141008", "#2c2416", "#4a3e26", "#6e5e3c", "#968458", "#bca97a", "#e0d0a4"), eye: hex("#ffcc40"), glow: hex("#ffa020"), glowK: 0.2, mouth: hex("#14060a"), rim: hex("#e4f0fa"), dust: R("#3a4a60", "#6a82a0", "#a8bed6", "#e4f0fa"), shade: hex("#02060e") },
  },
  bear: {
    grizzly: { fur: R("#0c0806", "#1c120c", "#2e1e14", "#44301e", "#5e4428", "#7e5e36", "#a47e4c"), dark: R("#080504", "#120c08", "#1e140e", "#2a1c14", "#38261a", "#4a3222", "#5e422c"), pale: R("#16100c", "#2e2218", "#4a3828", "#6a5238", "#8e6e4c", "#b48e64", "#d8b284"), skin: R("#0a0808", "#161212", "#221c1c", "#302626", "#403232", "#544242", "#6a5454"), tusk: bone, eye: hex("#ffb840"), glow: hex("#ff8a20"), glowK: 0.3, mouth: hex("#1a0608"), gum: hex("#7a2434"), tooth: hex("#efe8d6"), rim: hex("#c8a878"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
    black: { fur: R("#050406", "#0c0a0e", "#141218", "#1e1b22", "#2a262e", "#38343e", "#4a4552"), dark: R("#030204", "#070608", "#0c0a0e", "#121016", "#18161c", "#201e26", "#2a2832"), pale: R("#0e0a08", "#1e1610", "#32261a", "#4a3a26", "#665034", "#866a46", "#a8865a"), skin: R("#08060a", "#120e14", "#1c181e", "#28222a", "#342e38", "#443c48", "#564c5a"), tusk: bone, eye: hex("#ffd060"), glow: hex("#ffa030"), glowK: 0.3, mouth: hex("#160408"), gum: hex("#6a2030"), tooth: hex("#efe8d6"), rim: hex("#8a90a8"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000") },
    polar: { fur: R("#0c121c", "#1e2a38", "#38485a", "#5a6c7e", "#8698a8", "#b8c6d0", "#eef4f6"), dark: R("#0a0e16", "#18202c", "#2c3644", "#44505e", "#606c7a", "#808c98", "#a4aeb8"), pale: R("#141a24", "#2a3442", "#46525e", "#6a7684", "#949eaa", "#c0c8d0", "#f4f8fa"), skin: R("#040406", "#0a0a0e", "#121218", "#1c1c24", "#262632", "#323240", "#424252"), tusk: bone, eye: hex("#202430"), glow: hex("#6fd4f4"), glowK: 0.0, mouth: hex("#14060c"), gum: hex("#5a2a48"), tooth: hex("#f4fbff"), rim: hex("#bfe8ff"), dust: R("#3a4a60", "#6a82a0", "#a8bed6", "#e4f0fa"), shade: hex("#02060e"), breath: true },
    ember: { fur: R("#060304", "#0e0607", "#160a0a", "#200e0c", "#2c1410", "#3a1a14", "#4c2418"), dark: R("#2a0a04", "#4a1606", "#7a2808", "#b0440c", "#e07018", "#ffa83a", "#ffe08a"), pale: R("#120806", "#22100a", "#341810", "#4a2216", "#622e1c", "#7e3c24", "#9e4e30"), skin: R("#050303", "#0a0606", "#100a08", "#180e0c", "#201410", "#2a1a14", "#36221a"), tusk: R("#1a1410", "#2e2620", "#4a3e34", "#6a5a4a", "#8e7c66", "#b4a084", "#d8c8a8"), eye: hex("#ffe060"), glow: hex("#ff6a10"), glowK: 0.7, mouth: hex("#3a0802"), gum: hex("#a02010"), tooth: hex("#f4e0c0"), rim: hex("#ff8a3a"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060"), shade: hex("#000000"), embers: true },
  },
};

const WALK = { nh: 0, nf: 0.25, fh: 0.5, ff: 0.75 }, TROT = { nh: 0, ff: 0.02, fh: 0.5, nf: 0.52 }, GALLOP = { fh: 0, nh: 0.09, ff: 0.4, nf: 0.5 };
const KINDS = {
  boar: {
    rig: { lift: 0, pivot: [-3, -17], mid: -4, half: 17, fore: { n: [9.6, -14], f: [7.8, -14.4], l: [6.2, 6.4, 2.4], rest: [0.12, 1], fold: 1.6, pad: 1.0 }, hind: { n: [-14.2, -15], f: [-12, -15.4], l: [6.8, 6.6, 3.8], rest: [0.42, 0.9], fold: 0.7, pad: 1.0 } },
    home: { nf: [10.6, 0], ff: [7.2, 0], nh: [-14.6, 0], fh: [-11.2, 0] },
    gaits: { walk: { off: WALK, duty: 0.62, L: 7, lift: { nf: 2.4, ff: 2.4, nh: 2, fh: 2 }, cad: 0.8 }, trot: { off: TROT, duty: 0.45, L: 10, lift: { nf: 3, ff: 3, nh: 2.4, fh: 2.4 }, cad: 0.42 }, run: { off: GALLOP, duty: 0.32, L: 18, lift: { nf: 4, ff: 4, nh: 3.5, fh: 3.5 }, cad: 0.36 } },
    trunk: [[-21, -17.5], [-19.5, -21.5], [-14, -23.5], [-6, -24.5], [2, -26.5], [8, -27.5], [12.5, -25], [14.5, -19.5], [13.5, -13.5], [10, -10.5], [3, -9.8], [-4, -10.4], [-10, -11.2], [-15, -11.5], [-19.5, -13]],
    neck: [9.5, -19.5], neckLen: 4.6, neckA: 0.3, tail: [-20.4, -19], legR: { fore: [2.6, 1.5, 1.0], hind: [3.2, 1.7, 1.0] },
  },
  bear: {
    rig: { lift: 0, pivot: [-3, -18], mid: -4, half: 20, fore: { n: [11, -15], f: [8.6, -15.6], l: [9, 10.2, 2.8], rest: [0.2, 1], fold: 1.4, pad: 1.6 }, hind: { n: [-17, -16.5], f: [-14.6, -17], l: [9.6, 9.4, 5.6], rest: [0.96, 0.28], fold: 0.9, pad: 1.4 } },
    home: { nf: [12.4, 0], ff: [8.6, 0], nh: [-15.6, 0], fh: [-12, 0] },
    gaits: { walk: { off: WALK, duty: 0.66, L: 9, lift: { nf: 3, ff: 3, nh: 2.4, fh: 2.4 }, cad: 1.25 }, run: { off: GALLOP, duty: 0.34, L: 20, lift: { nf: 5, ff: 5, nh: 4, fh: 4 }, cad: 0.5 } },
    trunk: [[-24, -18], [-22, -26], [-15, -30], [-6, -30], [3, -33], [9, -34.5], [14, -31], [16.5, -24], [15.5, -15], [11, -11.5], [2, -11], [-6, -12.2], [-13, -12.5], [-20, -13], [-23.5, -14.5]],
    neck: [13, -24.5], neckLen: 5.4, neckA: 0.22, tail: [-23.4, -21], legR: { fore: [4.8, 3.6, 3.0], hind: [5.6, 3.4, 2.9] },
  },
};
KINDS.ram = {
  rig: { lift: 0, pivot: [-3, -19], mid: -4, half: 17, fore: { n: [9.6, -16], f: [7.6, -16.4], l: [7.2, 7.6, 2.6], rest: [0.12, 1], fold: 1.6, pad: 1.0 }, hind: { n: [-13.6, -17], f: [-11.4, -17.4], l: [7.8, 7.8, 4.4], rest: [0.42, 0.9], fold: 0.7, pad: 1.0 } },
  home: { nf: [10.6, 0], ff: [7, 0], nh: [-14, 0], fh: [-10.6, 0] },
  gaits: { walk: { off: WALK, duty: 0.62, L: 8, lift: { nf: 2.6, ff: 2.6, nh: 2.2, fh: 2.2 }, cad: 0.85 }, trot: { off: TROT, duty: 0.45, L: 11, lift: { nf: 3.2, ff: 3.2, nh: 2.6, fh: 2.6 }, cad: 0.44 }, run: { off: GALLOP, duty: 0.32, L: 19, lift: { nf: 4.2, ff: 4.2, nh: 3.6, fh: 3.6 }, cad: 0.38 } },
  trunk: [[-20, -19], [-19, -24], [-14, -27], [-6, -27.5], [2, -28.5], [8, -28.5], [12.5, -26], [14, -21], [13, -16], [9, -13.5], [2, -13], [-5, -13.6], [-11, -14], [-16, -14.5], [-19.5, -16]],
  neck: [10, -22], neckLen: 5, neckA: 0.15, tail: [-19.6, -21], legR: { fore: [2.4, 1.4, 1.0], hind: [3, 1.6, 1.0] },
};
const BOUND = { fh: 0, nh: 0.04, ff: 0.42, nf: 0.48 };
KINDS.tiger = {
  rig: { lift: 0, pivot: [-3, -17], mid: -4, half: 20, fore: { n: [11, -14.2], f: [8.8, -14.6], l: [8.2, 8.8, 2.8], rest: [0.22, 1], fold: 1.5, pad: 2 }, hind: { n: [-16.4, -15.6], f: [-14.2, -16], l: [9, 8.6, 5.2], rest: [0.62, 0.8], fold: 0.9, pad: 1.8 } },
  home: { nf: [12.8, 0], ff: [9.2, 0], nh: [-18, 0], fh: [-14.6, 0] },
  gaits: { walk: { off: WALK, duty: 0.64, L: 9, lift: { nf: 2.6, ff: 2.6, nh: 2.2, fh: 2.2 }, cad: 1.15 }, run: { off: GALLOP, duty: 0.3, L: 22, lift: { nf: 5, ff: 5, nh: 4.4, fh: 4.4 }, cad: 0.44 } },
  trunk: [[-24.5, -15], [-23.6, -20], [-18.5, -22.8], [-10, -22], [-2, -22.4], [6, -24.4], [12, -24.2], [16, -20.2], [16.4, -14.8], [12.6, -10.6], [4, -10.4], [-4, -11.6], [-12, -11.8], [-19, -11.6], [-23.4, -12.6]],
  neck: [13.4, -20.6], neckLen: 4.4, neckA: 0.12, tail: [-24, -19.6], legR: { fore: [3.6, 2.3, 1.9], hind: [4.2, 2.3, 1.7] }, paws: true, claws: true,
};
KINDS.deer = {
  rig: { lift: 0, pivot: [-3, -22], mid: -4, half: 15, fore: { n: [7.6, -20], f: [5.8, -20.4], l: [8.4, 8.3, 2.6], rest: [0.08, 1], fold: 1.7, pad: 1.0 }, hind: { n: [-13.2, -21], f: [-11, -21.4], l: [8.4, 8.2, 6], rest: [0.36, 0.93], fold: 0.7, pad: 1.0 } },
  home: { nf: [8.6, 0], ff: [5.4, 0], nh: [-13.6, 0], fh: [-10.6, 0] },
  gaits: { walk: { off: WALK, duty: 0.62, L: 9, lift: { nf: 3, ff: 3, nh: 2.6, fh: 2.6 }, cad: 0.9 }, trot: { off: TROT, duty: 0.44, L: 12, lift: { nf: 3.6, ff: 3.6, nh: 3, fh: 3 }, cad: 0.46 }, run: { off: BOUND, duty: 0.3, L: 22, lift: { nf: 5, ff: 5, nh: 4.6, fh: 4.6 }, cad: 0.42 } },
  trunk: [[-17.6, -22.4], [-16.4, -27], [-11, -29], [-3, -28.4], [4, -29.4], [9, -30], [12, -27.4], [12.4, -22.6], [10.6, -18.4], [6, -17], [-1, -17.4], [-8, -18], [-13.4, -18.2], [-17, -19.6]],
  neck: [9, -27.6], neckLen: 7.4, neckA: -0.9, tail: [-17.4, -25.6], legR: { fore: [1.9, 1.0, 0.75], hind: [2.7, 1.1, 0.75] },
};
KINDS.hare = {
  rig: { lift: 0, pivot: [-2, -8], mid: -2, half: 9, fore: { n: [4.4, -6.4], f: [3.2, -6.6], l: [3.4, 3.6, 1.6], rest: [0.2, 1], fold: 1.5, pad: 0.8 }, hind: { n: [-7, -7], f: [-5.8, -7.2], l: [4.8, 4.6, 5], rest: [0.95, 0.3], fold: 0.5, pad: 0.8 } },
  home: { nf: [5.4, 0], ff: [3.6, 0], nh: [-6.4, 0], fh: [-4.8, 0] },
  gaits: { walk: { off: BOUND, duty: 0.5, L: 6, lift: { nf: 2.6, ff: 2.6, nh: 2.4, fh: 2.4 }, cad: 0.5 }, run: { off: BOUND, duty: 0.3, L: 13, lift: { nf: 4.4, ff: 4.4, nh: 4, fh: 4 }, cad: 0.34 } },
  trunk: [[-10.4, -6], [-10, -10], [-7, -12.6], [-2, -12.6], [2, -11.8], [5.4, -10.6], [6.8, -8], [6, -5.2], [3, -4], [-2, -4.2], [-7, -4.4], [-9.6, -4.8]],
  neck: [5, -10.2], neckLen: 2.2, neckA: -0.8, tail: [-10.4, -9], legR: { fore: [1.3, 0.9, 0.7], hind: [2.4, 1.1, 0.9] }, paws: true, hop: true,
};
KINDS.beaver = {
  rig: { lift: 0, pivot: [-2, -8], mid: -3, half: 11, fore: { n: [5.2, -5.6], f: [3.8, -5.8], l: [3, 3, 1.6], rest: [0.3, 1], fold: 1.4, pad: 1.0 }, hind: { n: [-8, -6], f: [-6.6, -6.2], l: [3.6, 3.4, 2.6], rest: [0.9, 0.42], fold: 0.6, pad: 1.0 } },
  home: { nf: [6, 0], ff: [4.2, 0], nh: [-8.4, 0], fh: [-6.6, 0] },
  gaits: { walk: { off: WALK, duty: 0.66, L: 5, lift: { nf: 1.6, ff: 1.6, nh: 1.4, fh: 1.4 }, cad: 0.7 }, run: { off: TROT, duty: 0.44, L: 8, lift: { nf: 2.4, ff: 2.4, nh: 2, fh: 2 }, cad: 0.4 } },
  trunk: [[-13.4, -5], [-13, -9.6], [-9, -13], [-3, -14], [2, -13.4], [6, -11.6], [8.2, -8.4], [7.6, -5], [4, -3.2], [-2, -3], [-8, -3.2], [-12, -3.8]],
  neck: [6.6, -9.8], neckLen: 2, neckA: 0.1, tail: [-13.2, -6.6], legR: { fore: [1.6, 1.2, 1.0], hind: [2.2, 1.4, 1.1] }, paws: true,
};
for (const K of Object.values(KINDS)) K.RIG = quadRig(K.rig);

function base(K) {
  return {
    x: 0, y: 0, pitch: 0, flex: 0, stretch: 1, sy: 1, breath: 0, pivot: null,
    neck: K.neckA, head: 0, jaw: 0, ear: 0, eye: "open", glow: 1, crest: 0, tail: 0,
    feet: Object.fromEntries(Object.entries(K.home).map(([k, v]) => [k, [...v]])), flexL: { nf: 0, ff: 0, nh: 0, fh: 0 }, events: [],
  };
}
const legDust = (P, K, kind, t, size) => (leg, { p }) => {
  if (p < 0.2) P.events.push({ k: "dust", x: K.home[leg][0] + K.gaits[kind].L / 2, y: 0, age: p * K.gaits[kind].cad, life: 0.3, size, seed: leg.charCodeAt(0) * 3 + leg.charCodeAt(1) + Math.floor(t / K.gaits[kind].cad) * 11, vx: -K.gaits[kind].L / (K.gaits[kind].duty * K.gaits[kind].cad) });
};
function gaitOf(P, K, kind, t, o, dust = 0) {
  const g = K.gaits[kind];
  return cycle(P, g, Object.fromEntries(Object.entries(K.home).map(([k, v]) => [k, v[0]])), t, o.speed, (leg, info) => {
    P.flexL[leg] = info.q < 0 ? 0 : Math.sin(Math.PI * Math.min(1, info.q * (leg[1] === "f" ? 1.3 : 1.1)));
    if (dust) legDust(P, K, kind, t, dust)(leg, info);
  });
}

const hoofed = (K, flick = true) => ({
  idle(P, st, t) {
    const D = 4.2, u = wrap(st, D), root = smooth(0.4, 0.8, u) * (1 - smooth(2.4, 2.8, u));
    P.breath = Math.sin((TAU * t) / 1.5);
    P.neck = 0.3 + 0.55 * root;
    P.head = 0.35 * root + 0.06 * root * Math.sin(t * 18);
    P.pitch = 0.05 * root;
    P.ear = -0.6 * jerk(u - 3.2, 6);
    P.tail = Math.sin(t * 5) * bump(u, 3.4, 4.0);
    if (flick && root > 0.6) for (let i = 0; i < 2; i++) P.events.push({ k: "flick", age: wrap(t * 2.4 + i * 0.5, 1) * 0.5, seed: Math.floor(t * 2.4 + i * 0.5) * 3 + i });
  },
  walk(P, st, t, o) {
    const { ph } = gaitOf(P, K, "walk", t, o);
    P.y = 0.3 * Math.cos(2 * TAU * ph);
    P.head = 0.05 * Math.sin(2 * TAU * ph);
    P.tail = Math.sin(TAU * ph * 2) * 0.5;
  },
  trot(P, st, t, o) {
    const { ph } = gaitOf(P, K, "trot", t, o, 1.6);
    P.y = -0.6 * (0.5 - 0.5 * Math.cos(2 * TAU * (ph - 0.22)));
    P.neck = 0.4;
    P.tail = 0.8;
  },
  run(P, st, t, o) {
    const { ph } = gaitOf(P, K, "run", t, o, 2.4);
    P.flex = 0.6 * Math.cos(TAU * (ph - 0.02));
    P.y = -2.4 * bump(wrap(ph + 0.38, 1), 0, 0.42) + 0.5 * bump(ph, 0.05, 0.6);
    P.pitch = 0.06 * Math.sin(TAU * (ph - 0.2));
    P.neck = 0.55;
    P.head = 0.15;
    P.ear = -0.8;
    P.crest = 0.6;
    P.tail = 1;
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.8, u = clamp(st / dur), e = ease.outCubic(u);
    P.neck = 0.3 + 0.45 * e;
    P.head = 0.25 * e;
    P.pitch = 0.07 * e;
    P.y = 1.2 * e;
    P.crest = e;
    P.ear = -0.7 * e;
    P.glow = 1 + 1.3 * e;
    for (const [a, b] of [[0.1, 0.42], [0.5, 0.82]]) {
      const k = bump(u, a, b);
      if (k > 0) P.feet.nf = [K.home.nf[0] - 3.4 * k, -1.8 * k];
      if (u > (a + b) / 2) P.events.push({ k: "dust", x: K.home.nf[0] - 4, y: 0, age: (u - (a + b) / 2) * dur, life: 0.4, size: 2, seed: Math.round(a * 50), vx: -8 });
    }
    P.snort = u;
    P.x = Math.sin(t * 50) * 0.3 * smooth(0.7, 1, u);
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(2, 10, tr), H = K.home;
    const k = st < T1 ? ease.outQuad(st / T1) : 1, r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st)), toss = st < T1 ? 0 : jerk(st - T1, 5);
    P.x = lerp(lerp(0, X, k), 0, r);
    P.stretch = lerp(1 + 0.08 * k, 1, r);
    P.flex = -0.5 * k * (1 - r);
    P.neck = lerp(0.75, 0.3, r) - 0.5 * toss;
    P.head = lerp(0.25, 0, r) - 0.9 * toss;
    P.pitch = 0.05 - 0.08 * toss;
    P.crest = 1 - r;
    P.glow = lerp(2.2, 1, r);
    for (const leg of ["nf", "ff", "nh", "fh"]) {
      const front = leg[1] === "f", s = smooth(front ? 0.05 : 0.2, front ? 0.55 : 0.75, r);
      P.feet[leg] = [lerp(H[leg][0] + (front ? X + 3 : X * 0.6) * k, H[leg][0], ease.inOutSine(s)), -(front ? 3 : 2) * bump(st, 0, T1) - 2 * Math.sin(Math.PI * s) * (r > 0 ? 1 : 0)];
    }
    P.gore = st - T1;
    if (st > 0.02) P.events.push({ k: "dust", x: H.nh[0], y: 0, age: st - 0.02, life: 0.35, size: 2.8, seed: 19, vx: -14 });
  },
  hurt(P, st) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.4, 8);
    P.x = -2.4 * imp;
    P.y = -2 * Math.max(0, imp);
    for (const k of ["nf", "ff", "nh", "fh"]) P.feet[k] = [K.home[k][0] - 2.4 * imp, -2 * Math.max(0, imp)];
    P.neck = 0.3 - 0.5 * imp;
    P.head = -0.4 * imp;
    P.jaw = 0.4 * Math.max(0, imp);
    P.ear = -1;
    P.eye = st < 0.2 ? "shut" : "open";
    P.tail = 1;
  },
  stun(P, st, t) {
    const w = Math.sin((TAU * t) / 1.8);
    Object.assign(P, { x: 0.8 * w, y: 1.2, pitch: 0.06, neck: 0.75 + 0.1 * w, head: 0.2 + 0.15 * w, eye: "dizzy", glow: 0.4, ear: -0.8 });
    P.stars = t;
  },
  die(P, st) {
    const r0 = (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 10)) * (1 - smooth(0.1, 0.3, st)), k = ease.inQuad(smooth(0.1, 0.55, st)), H = K.home;
    P.x = -2 * r0;
    P.y = 9 * k;
    P.sy = 1 - 0.12 * k;
    P.pitch = 0.04 * k;
    for (const [leg, dx] of [["nf", 8], ["ff", 7], ["nh", -6], ["fh", -5]]) P.feet[leg] = [H[leg][0] + dx * k, 0];
    P.neck = 0.3 + 0.7 * k;
    P.head = 0.35 * k;
    P.eye = st > 0.5 ? "shut" : "dizzy";
    P.glow = 1 - k;
    P.tail = 0;
    if (st > 0.5) P.events.push({ k: "dust", x: -2, y: 0, age: st - 0.55, life: 0.5, size: 3.4, seed: 23, vx: 0 });
  },
});
const BOAR = hoofed(KINDS.boar), RAM = hoofed(KINDS.ram, false);

const BEAR = {
  idle(P, st, t) {
    const D = 4.8, u = wrap(st, D), sniff = smooth(2.4, 2.8, u) * (1 - smooth(3.6, 4.0, u));
    P.breath = Math.sin((TAU * t) / 2.2);
    P.x = 0.5 * Math.sin((TAU * t) / 3.6);
    P.head = 0.12 * Math.sin((TAU * t) / 3.6) - 0.45 * sniff + 0.04 * sniff * Math.sin(t * 22);
    P.neck = KINDS.bear.neckA - 0.5 * sniff;
    P.ear = 0.3 * jerk(u - 1.4, 6);
  },
  walk(P, st, t, o) {
    const { ph } = gaitOf(P, KINDS.bear, "walk", t, o);
    P.y = 0.5 * Math.cos(2 * TAU * ph);
    P.pitch = 0.02 * Math.sin(TAU * ph);
    P.head = 0.08 * Math.sin(TAU * (ph - 0.2)) + 0.1;
    P.neck = KINDS.bear.neckA + 0.1;
  },
  run(P, st, t, o) {
    const { ph } = gaitOf(P, KINDS.bear, "run", t, o, 3);
    P.flex = 0.7 * Math.cos(TAU * (ph - 0.02));
    P.y = -2.6 * bump(wrap(ph + 0.38, 1), 0, 0.42) + 0.6 * bump(ph, 0.05, 0.6);
    P.pitch = 0.06 * Math.sin(TAU * (ph - 0.2));
    P.neck = 0.3;
    P.head = 0.1;
    P.ear = -0.6;
    P.jaw = 0.15;
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.9, u = clamp(st / dur), e = ease.inOutSine(u), H = KINDS.bear.home;
    P.pivot = [-15, -17];
    P.pitch = -1.12 * e;
    P.feet.nh = [H.nh[0] + 1.5 * e, 0];
    P.feet.fh = [H.fh[0] - 1 * e, 0];
    P.flexL.nf = P.flexL.ff = 0.6 * e;
    const sw = Math.sin(t * 9) * 1.2 * smooth(0.6, 1, u);
    P.feet.nf = [lerp(H.nf[0], -2, e), lerp(0, -40, e) + sw];
    P.feet.ff = [lerp(H.ff[0], -6, e), lerp(0, -38, e) - sw];
    P.neck = lerp(KINDS.bear.neckA, 1.2, e);
    P.head = lerp(0, 0.3, e);
    P.jaw = 0.7 * smooth(0.4, 0.8, u);
    P.ear = -0.7 * e;
    P.glow = 1 + 1.3 * e;
    P.roaring = smooth(0.5, 0.8, u);
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(1, 5, tr), H = KINDS.bear.home;
    const k = st < T1 ? ease.inQuad(st / T1) : 1, r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st));
    P.pivot = [-15, -17];
    P.pitch = lerp(lerp(-1.12, 0.12, k), 0, r);
    P.x = lerp(X * k, 0, r);
    P.feet.nf = [lerp(lerp(-2, H.nf[0] + 6, k), H.nf[0], r), lerp(-40, 0, k)];
    P.feet.ff = [lerp(lerp(-6, H.ff[0] + 6, k), H.ff[0], r), lerp(-38, 0, k)];
    P.flexL.nf = P.flexL.ff = 0.6 * (1 - k);
    P.neck = lerp(lerp(1.2, 0.4, k), KINDS.bear.neckA, r);
    P.head = lerp(0.3, 0, r);
    P.jaw = lerp(0.6, 0, r) * (st < T1 ? 1 : 0.6);
    P.glow = lerp(2.3, 1, r);
    P.y = lerp(1.6 * k, 0, r);
    if (st >= T1) P.events.push({ k: "slam", age: st - T1, x: H.nf[0] + 6 + X });
  },
  hurt(P, st) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 7);
    P.x = -2.4 * imp;
    P.pitch = -0.08 * imp;
    P.neck = KINDS.bear.neckA - 0.5 * imp;
    P.head = -0.3 * imp;
    P.jaw = 0.5 * Math.max(0, imp);
    P.ear = -0.9 * Math.max(0, imp);
    P.eye = st < 0.2 ? "shut" : "open";
  },
  stun(P, st, t) {
    const w = Math.sin((TAU * t) / 2.0);
    Object.assign(P, { x: 1 * w, y: 1.4, pitch: 0.05, neck: 0.7 + 0.12 * w, head: 0.2 + 0.2 * w, eye: "dizzy", glow: 0.4, ear: -0.5 });
    P.stars = t;
  },
  die(P, st) {
    const r0 = (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 9)) * (1 - smooth(0.1, 0.3, st)), k = ease.inOutSine(smooth(0.1, 0.6, st)), f = ease.inQuad(smooth(0.5, 1.0, st)), H = KINDS.bear.home;
    P.x = -2 * r0;
    P.pitch = 0.2 * k - 0.2 * f;
    P.y = 5 * k + 5.5 * f;
    for (const [leg, dx] of [["nf", 5], ["ff", 4]]) P.feet[leg] = [H[leg][0] + dx * k, 0];
    for (const [leg, dx] of [["nh", 7], ["fh", 6]]) P.feet[leg] = [H[leg][0] + dx * f - 2 * f, 0];
    P.neck = KINDS.bear.neckA + 0.8 * k;
    P.head = 0.2 * k;
    P.eye = st > 0.9 ? "shut" : "dizzy";
    P.glow = 1 - k;
    P.jaw = 0.2 * k;
    for (const [at, x, s] of [[0.6, 10, 3], [1.0, -6, 4], [1.02, 6, 3.2]]) P.events.push({ k: "dust", x, y: 0, age: st - at, life: 0.5, size: s, seed: Math.round(at * 91) + x, vx: 0 });
  },
  roar(P, st, t) {
    const D = 2.4, u = wrap(st, D), up = smooth(0.15, 0.45, u) * (1 - smooth(1.8, 2.2, u));
    P.neck = KINDS.bear.neckA + 0.15 * up;
    P.head = -0.25 * up;
    P.jaw = 0.9 * up + 0.05 * up * Math.sin(t * 40);
    P.x = 1.4 * up + Math.sin(t * 45) * 0.3 * up;
    P.pitch = 0.04 * up;
    P.ear = -0.8 * up;
    P.glow = 1 + 1.2 * up;
    P.roaring = up;
  },
};
KINDS.boar.ACT = BOAR;
KINDS.ram.ACT = RAM;
KINDS.bear.ACT = BEAR;

const TIGER = {
  idle(P, st, t) {
    const D = 5.2, u = wrap(st, D);
    P.breath = Math.sin((TAU * t) / 1.9);
    P.x = 0.35 * Math.sin((TAU * t) / 3.4);
    P.head = 0.1 * Math.sin((TAU * t) / 5.2) - 0.18 * bump(u, 2.6, 3.6);
    P.eye = (u > 1.2 && u < 1.36) || (u > 4.4 && u < 4.5) ? "shut" : "open";
    P.ear = -0.5 * jerk(u - 3.9, 7);
    P.tail = 0.35 + 0.3 * bump(u, 0.4, 2.2);
  },
  walk(P, st, t, o) {
    const { ph } = gaitOf(P, KINDS.tiger, "walk", t, o);
    P.y = 0.6 + 0.3 * Math.cos(2 * TAU * ph);
    P.pitch = 0.015 * Math.sin(TAU * ph);
    P.neck = 0.25;
    P.head = 0.05 - 0.04 * Math.sin(2 * TAU * ph);
    P.tail = 0.5;
  },
  run(P, st, t, o) {
    const { ph } = gaitOf(P, KINDS.tiger, "run", t, o, 2.6);
    P.flex = 0.9 * Math.cos(TAU * (ph - 0.02));
    P.stretch = 1 - 0.06 * Math.cos(TAU * (ph - 0.02));
    P.y = -2.6 * bump(wrap(ph + 0.38, 1), 0, 0.42) + 0.6 * bump(ph, 0.05, 0.6);
    P.pitch = 0.07 * Math.sin(TAU * (ph - 0.2));
    P.neck = 0.2; P.head = 0.08; P.ear = -0.8; P.jaw = 0.12; P.tail = 1;
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.9, u = clamp(st / dur), e = ease.outCubic(u), H = KINDS.tiger.home;
    P.y = 5 * e; P.pitch = 0.06 * e; P.flex = -0.25 * e;
    P.feet.nh = [H.nh[0] + 3.6 * e, 0]; P.feet.fh = [H.fh[0] + 3 * e, 0];
    P.feet.nf = [H.nf[0] + 1.6 * e, 0];
    P.neck = lerp(KINDS.tiger.neckA, 0.45, e); P.head = lerp(0, -0.18, e);
    P.ear = -0.9 * e; P.jaw = 0.25 * smooth(0.5, 0.9, u); P.glow = 1 + 1.3 * e; P.eye = u > 0.3 ? "squint" : "open";
    P.x = -1.4 * e + Math.sin(t * 22) * 0.6 * smooth(0.45, 1, u);
    P.tail = 1.4 * e;
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(2, 11, tr), H = KINDS.tiger.home;
    if (st < T1) {
      const k = ease.outQuad(st / T1);
      Object.assign(P, { x: lerp(-1.4, X, k), y: lerp(5, -5, k), pitch: lerp(0.06, -0.32, k), stretch: lerp(1, 1.12, k), flex: lerp(-0.25, -0.8, k) });
      P.feet.nf = [lerp(H.nf[0], H.nf[0] + X + 9, k), lerp(0, -13, k)]; P.feet.ff = [lerp(H.ff[0], H.ff[0] + X + 9, k), lerp(0, -11, k)];
      P.flexL.nf = P.flexL.ff = 0.5 * k;
      P.feet.nh = [H.nh[0] + 3.6, 0]; P.feet.fh = [H.fh[0] + 3, 0];
      Object.assign(P, { neck: 0.1, head: -0.15, jaw: 0.9 * k, ear: -1, glow: 2.3, tail: 1.6 });
    } else if (st < T2) {
      const a = (st - T1) / (T2 - T1), land = ease.inOutSine(Math.min(1, a / 0.7));
      Object.assign(P, { x: X, y: lerp(-5, 1.2, land), pitch: lerp(-0.32, 0.08, land), stretch: lerp(1.12, 0.96, land), flex: lerp(-0.8, 0.35, land) });
      P.feet.nf = [H.nf[0] + X + 7, lerp(-13, 0, land)]; P.feet.ff = [H.ff[0] + X + 7, lerp(-11, 0, land)];
      const hk = ease.inOutSine(a);
      P.feet.nh = [lerp(H.nh[0] + 3.6, H.nh[0] + X, hk), -2.6 * Math.sin(Math.PI * a)]; P.feet.fh = [lerp(H.fh[0] + 3, H.fh[0] + X, hk), -2 * Math.sin(Math.PI * a)];
      Object.assign(P, { neck: 0.3, head: 0.15 * Math.sin(a * TAU * 2) * (1 - a), jaw: 0.5 * (1 - a), ear: -1, glow: 2, tail: 1.2 });
      if (a > 0.6) P.events.push({ k: "slam", age: st - (T1 + 0.6 * (T2 - T1)), x: H.nf[0] + X + 7 });
    } else {
      const r = ease.inOutSine(smooth(T2, T3, st));
      const step = (leg, from, k0, k1) => { const k = smooth(k0, k1, r); return [lerp(from, H[leg][0], ease.inOutSine(k)), -2 * Math.sin(Math.PI * k)]; };
      Object.assign(P, { x: lerp(X, 0, r), y: lerp(1.2, 0, r), pitch: lerp(0.08, 0, r), flex: lerp(0.35, 0, r), neck: lerp(0.3, KINDS.tiger.neckA, r), jaw: 0.3 * (1 - r), ear: lerp(-1, 0, r), glow: lerp(2, 1, r), tail: lerp(1.2, 0.5, r) });
      P.feet.nf = step("nf", H.nf[0] + X + 7, 0.05, 0.5); P.feet.ff = step("ff", H.ff[0] + X + 7, 0.15, 0.6);
      P.feet.nh = step("nh", H.nh[0] + X, 0.35, 0.8); P.feet.fh = step("fh", H.fh[0] + X, 0.45, 0.9);
    }
  },
  hurt(P, st) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 8);
    Object.assign(P, { x: -2.6 * imp, y: 0.6 * Math.abs(imp), flex: 0.3 * imp, neck: KINDS.tiger.neckA - 0.4 * imp, head: -0.35 * imp, jaw: 0.6 * Math.max(0, imp), ear: -1, eye: st < 0.2 ? "shut" : "open", tail: 1.4 });
  },
  stun(P, st, t) {
    const w = Math.sin((TAU * t) / 2.0);
    Object.assign(P, { x: 0.9 * w, y: 1.6, pitch: 0.05, neck: 0.6 + 0.1 * w, head: 0.25 + 0.18 * w, eye: "dizzy", glow: 0.4, ear: -0.6, tail: 0.2 });
    P.stars = t;
  },
  die(P, st) {
    const r0 = (st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 10)) * (1 - smooth(0.1, 0.3, st)), k = ease.inOutSine(smooth(0.1, 0.6, st)), f = ease.inQuad(smooth(0.5, 1.0, st)), H = KINDS.tiger.home;
    P.x = -2.4 * r0; P.pitch = 0.18 * k - 0.18 * f; P.y = 4.4 * k + 4.6 * f;
    for (const [leg, dx] of [["nf", 6], ["ff", 5]]) P.feet[leg] = [H[leg][0] + dx * k, 0];
    for (const [leg, dx] of [["nh", 6], ["fh", 5]]) P.feet[leg] = [H[leg][0] + dx * f - 2 * f, 0];
    Object.assign(P, { neck: KINDS.tiger.neckA + 0.8 * k, head: 0.25 * k, eye: st > 0.9 ? "shut" : "dizzy", glow: 1 - k, jaw: 0.25 * k, tail: 0 });
    for (const [at, x, sz] of [[0.6, 10, 3], [1.0, -8, 3.6], [1.02, 4, 3]]) P.events.push({ k: "dust", x, y: 0, age: st - at, life: 0.5, size: sz, seed: Math.round(at * 77) + x, vx: 0 });
  },
  roar(P, st, t) {
    const D = 1.8, u = wrap(st, D), up = smooth(0.1, 0.35, u) * (1 - smooth(1.4, 1.7, u));
    Object.assign(P, { neck: KINDS.tiger.neckA - 0.25 * up, head: -0.35 * up, jaw: 1 * up + 0.05 * up * Math.sin(t * 40), x: 1.2 * up, y: 1.2 * up, ear: -1 * up, glow: 1 + 1.2 * up, tail: 1.2 * up });
    P.roaring = up;
  },
};
KINDS.tiger.ACT = TIGER;
KINDS.deer.ACT = hoofed(KINDS.deer, false);
const HOP = (kind, P, t, o, gait) => {
  const { ph } = gaitOf(P, KINDS[kind], gait, t, o);
  P.flex = 0.8 * Math.cos(TAU * (ph - 0.1));
  P.y = -(gait === "run" ? 4 : 2.4) * bump(wrap(ph + 0.42, 1), 0, 0.5);
  P.pitch = 0.1 * Math.sin(TAU * (ph - 0.15));
  P.ear = gait === "run" ? -0.9 : -0.3;
};
KINDS.hare.ACT = { ...hoofed(KINDS.hare, false), walk: (P, st, t, o) => HOP("hare", P, t, o, "walk"), run: (P, st, t, o) => HOP("hare", P, t, o, "run") };
const BV = hoofed(KINDS.beaver, false);
KINDS.beaver.ACT = { ...BV,
  walk(P, st, t, o) { BV.walk(P, st, t, o); P.pitch = 0.04 * Math.sin(TAU * (t / KINDS.beaver.gaits.walk.cad)); P.tail = 0.3; },
  strike(P, st, t, o) { BV.strike(P, st, t, o); P.jaw = 0.8 * (st < 0.09 ? st / 0.09 : Math.max(0, 1 - (st - 0.09) / 0.3)); P.head = Math.min(P.head, 0.1); },
};

const GW = 120, GH = 92, GX = -50, GY = -84;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
const saw = (v) => v - Math.floor(v) - 0.5;
const furJag = (a) => (x, y) => a * saw((x * 0.45 + y * 0.9) / 3.1);

function paintLeg(K, kind, L, pal) {
  const { root: S, j: J, w: W, paw: Pw } = L, r = K.legR[L.front ? "fore" : "hind"], ang = Math.atan2(J[1] - S[1], J[0] - S[0]), bear = kind === "bear" || kind === "tiger", paw = bear || K.paws;
  F.begin();
  if (L.front) F.ellipse(...lerp2(S, J, 0.35), r[0] * 1.3, r[0] * 0.95, ang);
  else F.ellipse(...lerp2(S, J, 0.4), r[0] * 1.5, r[0] * 1.15, ang);
  F.tube([S, J, W, Pw], [r[0], r[1], r[2], r[2] * 0.95]);
  if (paw) F.ellipse(Pw[0] + (bear ? 1.2 : 0.6), Pw[1] + (kind === "tiger" ? -0.6 : 0.2), bear ? 3.4 : r[2] * 1.6, bear ? 1.6 : r[2] * 0.9, Math.atan2(L.d[1], L.d[0]) - Math.PI / 2);
  F.bump(...lerp2(S, J, 0.4), r[0] * 1.4, r[0], r[0] * 0.35, ang);
  const sj = [S[0] - J[0], S[1] - J[1]], l2 = sj[0] * sj[0] + sj[1] * sj[1];
  F.paint({ R: bear ? 2.4 : 1.4, far: L.far ? 1 : 0, jag: furJag(0.04), mat: (x, y) => (!paw && y > Pw[1] - (kind === "deer" ? 1.1 : 1.6) ? pal.hoof : paw || kind === "deer" || (x - J[0]) * sj[0] + (y - J[1]) * sj[1] > -0.2 * l2 ? pal.fur : pal.dark) });
  if (kind === "tiger") {
    for (const k of [0.3, 0.55]) { const [x, y] = lerp2(S, J, k); F.shift(Math.round(x), Math.round(y), -2); F.shift(Math.round(x) + 1, Math.round(y) - 1, -2); }
  }
  if (paw && !bear) return;
  if (kind === "deer") return;
  if (bear) for (let i = 0; i < 3; i++) F.set(Math.round(Pw[0] + 3.6 + i * 0.2), Math.round(Pw[1] - 0.6 + i * 0.9), pal.tusk[5]);
  else {
    const hx = Math.round(Pw[0] + 1.2), hy = Math.round(Pw[1]);
    F.set(hx, hy, pal.hoof[1]);
    F.set(hx + 1, hy - 1, pal.hoof[5]);
  }
}

function paintTail(K, kind, P, T, pal, t) {
  if (kind === "tiger") {
    const pts = [T(...K.tail)], n = 13;
    for (let i = 1; i <= n; i++) {
      const a = 2.55 - i * 0.07 + Math.sin(t * (2.2 + 3 * P.tail) - i * 0.45) * (0.05 + 0.12 * P.tail) * (i / n) * 2.4;
      pts.push([pts[i - 1][0] + Math.cos(a) * 1.75, pts[i - 1][1] + Math.sin(a) * 1.75]);
    }
    F.begin().tube(pts, pts.map((_, i) => 1.5 - i * 0.04));
    F.paint({ R: 1.2, jag: furJag(0.05), mat: (x, y) => { let b = 0, bd = 1e9; pts.forEach(([px, py], i) => { const d = (x - px) ** 2 + (y - py) ** 2; if (d < bd) (bd = d), (b = i); }); return b >= n - 1 || (b > 2 && b % 3 === 0) ? pal.dark : pal.fur; } });
    return;
  }
  if (kind === "deer" || kind === "hare") {
    const tb = T(...K.tail), a = (kind === "hare" ? 3.6 : 3.4) - 0.3 * P.tail, s = kind === "hare" ? 1.5 : 1.7;
    F.begin().ellipse(tb[0] + Math.cos(a) * s, tb[1] + Math.sin(a) * s, s * 1.2, s * 0.95, a).paint({ R: 1, mat: () => pal.pale });
    return;
  }
  if (kind === "beaver") {
    const tb = T(...K.tail), a = 2.95 + 0.15 * P.tail + 0.05 * Math.sin(t * 2), L = 9, mid = [tb[0] + Math.cos(a) * L / 2, tb[1] + Math.sin(a) * L / 2];
    F.begin().ellipse(mid[0], mid[1], L / 2 + 0.6, 2.1, a).paint({ R: 1.2, mat: () => pal.dark, lift: 0.05 });
    for (let i = 1; i < 5; i++) { const k = i / 5, x = tb[0] + Math.cos(a) * L * k, y = tb[1] + Math.sin(a) * L * k; F.shift(Math.round(x), Math.round(y) - 1, -1); F.shift(Math.round(x), Math.round(y) + 1, -1); }
    return;
  }
  const short = kind !== "boar", tb = T(...K.tail), n = short ? 2 : 6, base = short ? 2.6 : 1.9 + P.tail * 0.9, pts = [tb];
  for (let i = 1; i <= n; i++) {
    const a = base + i * 0.08 + Math.sin(t * 6 - i) * 0.25 * P.tail;
    pts.push([pts[i - 1][0] + Math.cos(a) * 1.6, pts[i - 1][1] + Math.sin(a) * 1.6]);
  }
  F.begin().tube(pts, pts.map((_, i) => (short ? 2.2 - i * 0.4 : i === n ? 1.4 : 0.7)));
  F.paint({ R: 1, mat: (x, y) => (kind === "boar" && Math.hypot(x - pts[n][0], y - pts[n][1]) < 1.6 ? pal.dark : pal.fur) });
}

function headFrame(K, P, T) {
  const NB = T(...K.neck), na = P.neck + P.pitch, HJ = [NB[0] + Math.cos(na) * K.neckLen, NB[1] + Math.sin(na) * K.neckLen], hb = P.head + P.pitch * 0.5;
  const Hf = (x, y) => {
    const [rx, ry] = turn(x, y, hb);
    return [HJ[0] + rx, HJ[1] + ry];
  };
  return { NB, HJ, hb, Hf, Hinv: (x, y) => turn(x - HJ[0], y - HJ[1], -hb), cell: (x, y) => Hf(x, y).map(Math.round) };
}

function paintBoarHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  const ear = (dx, far) => F.begin().poly([[-1.4, -4.2], [1.4, -4.6], [-1.2 + P.ear * 2, -8.4 - P.ear * 0.5]].map(([x, y]) => Hf(x + dx, y))).paint({ R: 1, far: far ? 1 : 0, mat: () => pal.fur });
  ear(1.2, true);
  const ja = P.jaw * 0.6, jaw = [[3, 2.2], [11, 2.4], [10.4, 3.8], [3.4, 4.6]].map(([x, y]) => turn(x - 3, y - 2.2, ja)).map(([x, y]) => [x + 3, y + 2.2]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => pal.fur, lift: -0.05 });
  F.begin().poly([[-2.2, -5.2], [3, -5.2], [8, -3.4], [12.4, -1.8], [13.2, 0.2], [12.8, 2], [10, 2.6], [4, 3.4], [-1.5, 4.2], [-3.4, 0.6]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(3, -2), 3, 2.4, 0.9, hb).bump(...Hf(9, -1.4), 3.4, 1, 0.5, hb);
  F.paint({ R: 2.4, jag: furJag(0.04), mat: (x, y) => (Hinv(x, y)[0] > 11.4 ? pal.skin : Hinv(x, y)[1] < -3.8 + saw(Hinv(x, y)[0] * 0.8) * 0.8 ? pal.dark : pal.fur) });
  ear(0, false);
  const tj = (x, y) => {
    const [a, b] = turn(x - 3, y - 2.2, ja);
    return Hf(a + 3, b + 2.2);
  };
  F.begin().tube([tj(8.6, 2.6), tj(10.2, 0.8), tj(10.6, -1.4)], [0.9, 0.75, 0.5]).paint({ R: 0.8, mat: () => pal.tusk, slope: 1.4 });
  const [ex, ey] = cell(4.4, -2.2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]), F.set(ex + 1, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.dark[0]), F.shift(ex, ey - 1, 2), F.shift(ex + 1, ey - 1, 2);
  for (const [x, y] of [[13, -0.6], [13, 0.8]]) F.set(...cell(x, y), pal.skin[1]);
  return { eye: [ex, ey], snout: Hf(13.6, 0.2), tusk: tj(10.6, -1.4) };
}

function paintBearHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  const ear = (dx, far) => F.begin().ellipse(...Hf(0.4 + dx - P.ear * 0.8, -5.6 + Math.abs(P.ear) * 0.6), 2, 1.9).paint({ R: 1.2, far: far ? 1 : 0, mat: () => pal.fur });
  ear(1.6, true);
  const ja = P.jaw * 0.7, hinge = [4.6, 1.4], jaw = [[0, 0], [7.2, 0.4], [6.8, 1.8], [0.6, 2.4]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + hinge[0], y + hinge[1]]);
  if (P.jaw > 0.1) {
    F.begin().poly([[4.6, 0.8], [11.6, 0.8], jaw[1], [4.8, 2.2]].map(([x, y]) => Hf(x, y)));
    const [x0, y0, x1, y1] = F.box;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
  }
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1.2, mat: () => pal.pale, lift: -0.05 });
  F.begin().ellipse(...Hf(2, -1.4), 5.4, 4.8, hb).poly([[5, -3.4], [10.6, -1.8], [12.4, -0.2], [12.2, 1.2], [10.6, 1.8], [5.4, 2.4]].map(([x, y]) => Hf(x, y)));
  const ruff = [];
  for (let a = 1.6; a <= 3.2; a += 0.25) ruff.push(Hf(1.6 + Math.cos(a) * 5.4, -0.8 + Math.sin(a) * 4.8));
  tufts(F, ruff, 1, ruff.length - 1, 1.8, 1.6, (x, y) => F.has(x, y), 41, 1.1, 1.1);
  F.bump(...Hf(4.6, -3.2), 2, 1, 0.8, hb);
  F.paint({ R: 2.6, jag: furJag(0.04), mat: (x, y) => (Hinv(x, y)[0] > 6 ? pal.pale : pal.fur) });
  ear(0, false);
  F.shift(...Hf(0.6, -5.4), 2);
  if (P.jaw > 0.12) {
    for (const [x, y] of [[10.6, 1.0], [10.6, 1.8]]) F.set(...cell(x, y), pal.tooth);
    const lf = Hf(...[jaw[1][0] - 1.2, jaw[1][1] - 0.6]);
    F.set(Math.round(lf[0]), Math.round(lf[1]), pal.tooth);
    F.set(Math.round(lf[0]), Math.round(lf[1]) - 1, pal.tooth);
  }
  const [ex, ey] = cell(6.2, -2.2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]), F.set(ex + 1, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.dark[0]);
  F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2);
  const [nx, ny] = cell(12, -0.6);
  F.set(nx, ny, pal.skin[1]), F.set(nx + 1, ny, pal.skin[1]), F.set(nx, ny + 1, pal.skin[1]), F.set(nx, ny, pal.skin[4]);
  return { eye: [ex, ey], snout: Hf(12.6, 0.2), mouth: Hf(11, 1.6) };
}

function paintRamHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  F.begin().poly([[-1.4, -2.8], [1.4, -3.2], [-1.8, 0.6]].map(([x, y]) => Hf(x + 0.4 + P.ear, y))).paint({ R: 0.9, far: 1, mat: () => pal.dark });
  const ja = P.jaw * 0.5, jaw = [[3, 1.6], [8.6, 1.6], [8, 2.8], [3.4, 3.4]].map(([x, y]) => turn(x - 3, y - 1.6, ja)).map(([x, y]) => [x + 3, y + 1.6]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => pal.dark, lift: -0.04 });
  F.begin().ellipse(...Hf(1, -2.4), 3.6, 3.2, hb).poly([[2, -5], [6, -3.8], [9.6, -2], [10.4, -0.4], [10, 1], [7.2, 1.6], [2, 1.8], [-1, 0.6]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(5.4, -3), 3, 1, 0.6, hb).paint({ R: 2, mat: (x, y) => (Hinv(x, y)[0] > 7 ? pal.dark : pal.fur) });
  const pts = [], rs = [];
  for (let k = 0; k <= 15; k++) {
    const ang = -1.35 - k * 0.36, r = 5.2 - k * 0.24;
    pts.push(Hf(-1 + Math.cos(ang) * r, -2.4 + Math.sin(ang) * r));
    rs.push(2.4 - k * 0.12);
  }
  F.begin().tube(pts, rs).paint({ R: 1.4, slope: 1.3, mat: () => pal.tusk });
  for (let k = 1; k < 15; k += 2) F.shift(...pts[k], 1);
  const [ex, ey] = cell(4.6, -2.2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]), F.set(ex + 1, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.dark[0]), F.set(ex - 1, ey, pal.eye);
  F.set(...cell(9.8, -0.6), pal.skin[1]);
  return { eye: [ex, ey], snout: Hf(10.6, 0.2), tusk: pts[3] };
}

function paintTigerHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  const ear = (dx, far) => F.begin().ellipse(...Hf(-0.4 + dx - P.ear * 0.7, -5.2 + Math.abs(P.ear) * 0.8), 1.7, 1.6).paint({ R: 1, far: far ? 1 : 0, mat: () => pal.fur });
  ear(1.8, true);
  const ja = P.jaw * 0.75, hinge = [3.6, 1.6], jaw = [[0, 0], [6.6, 0.3], [6.2, 1.8], [0.4, 2.4]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + hinge[0], y + hinge[1]]);
  if (P.jaw > 0.1) {
    F.begin().poly([[3.6, 0.8], [10.2, 0.8], jaw[1], [3.8, 2.2]].map(([x, y]) => Hf(x, y)));
    const [x0, y0, x1, y1] = F.box;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
  }
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1.1, mat: () => pal.pale, lift: -0.04 });
  F.begin().ellipse(...Hf(1.6, -1.2), 5, 4.5, hb).poly([[4, -3.2], [8.8, -2.2], [10.6, -0.6], [10.4, 1.2], [8.6, 2], [4.4, 2.4]].map(([x, y]) => Hf(x, y)));
  const ruff = [];
  for (let a = 1.5; a <= 3.1; a += 0.22) ruff.push(Hf(1.2 + Math.cos(a) * 5.2, 0 + Math.sin(a) * 4.4));
  tufts(F, ruff, 1, ruff.length - 1, 1.6, 1.8, (x, y) => F.has(x, y), 43, 1.1, 1.2);
  F.bump(...Hf(3.6, -2.8), 2.4, 1.2, 0.7, hb);
  F.paint({ R: 2.4, jag: furJag(0.04), mat: (x, y) => { const [u, v] = Hinv(x, y); return (u > 5.4 && v > -1.2) || (u < 3 && v > 1.4) ? pal.pale : pal.fur; } });
  ear(0, false);
  F.shift(...Hf(-0.2, -5.2), 2);
  for (const [x, y] of [[1, -4.6], [2.4, -4.8], [3.8, -4.4], [0, -3.4], [-1.6, -1.4], [-1.2, 0.2], [-0.4, 1.4], [5.2, -3.4]]) F.set(...cell(x, y), pal.dark[2]);
  if (P.jaw > 0.12) {
    for (const [x, y] of [[9.6, 1.0], [9.6, 1.8], [7.2, 1.0]]) F.set(...cell(x, y), pal.tooth);
    const lf = Hf(jaw[1][0] - 1, jaw[1][1] - 0.8);
    F.set(Math.round(lf[0]), Math.round(lf[1]), pal.tooth);
  }
  const [ex, ey] = cell(5.4, -2.2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]), F.set(ex + 1, ey, pal.dark[1]);
  else if (P.eye === "squint") F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.dark[1]), F.set(ex - 1, ey - 1, pal.dark[1]), F.set(ex, ey - 1, pal.dark[1]), F.set(ex + 1, ey - 1, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.dark[0]), F.set(ex, ey - 1, pal.dark[1]);
  const [nx, ny] = cell(10.4, -0.8);
  F.set(nx, ny, pal.skin[3]), F.set(nx - 1, ny, pal.skin[2]), F.set(nx, ny + 1, pal.skin[1]);
  return { eye: [ex, ey], snout: Hf(10.8, 0.2), mouth: Hf(9.6, 1.6) };
}

function paintDeerHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  const ear = (dx, far) => F.begin().poly([[-1.8, -2.4], [0.6, -3.4], [-3.4 - P.ear * 2, -6.4 + P.ear], [-3.6 - P.ear * 2, -5.2 + P.ear]].map(([x, y]) => Hf(x + dx, y))).paint({ R: 1, far: far ? 1 : 0, mat: () => pal.fur });
  ear(0.6, true);
  const ja = P.jaw * 0.5, jaw = [[3, 1.4], [9, 1.6], [8.6, 2.6], [3.4, 2.8]].map(([x, y]) => turn(x - 3, y - 1.4, ja)).map(([x, y]) => [x + 3, y + 1.4]);
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => pal.pale, lift: -0.04 });
  F.begin().ellipse(...Hf(0.6, -1.6), 3.2, 2.8, hb).poly([[1.6, -4], [6, -2.8], [9.4, -1.4], [10.2, 0], [9.8, 1.4], [6.6, 1.8], [1.6, 1.8], [-1.6, 0.4]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4.6, -2.2), 3, 1, 0.5, hb).paint({ R: 1.8, mat: (x, y) => { const [u, v] = Hinv(x, y); return v > 0.9 ? pal.pale : u > 9 ? pal.skin : pal.fur; } });
  ear(-0.4, false);
  for (const sd of [1, -1]) {
    const base = Hf(0.4 + (sd < 0 ? 0.8 : 0), -3.8), beam = [base], far = sd < 0;
    for (let i = 1; i <= 6; i++) { const a = -1.9 - i * 0.12 + hb; beam.push([beam[i - 1][0] + Math.cos(a) * 1.8, beam[i - 1][1] + Math.sin(a) * 1.8]); }
    F.begin().tube(beam, beam.map((_, i) => 0.9 - i * 0.06));
    for (const [i, L] of [[1, 3], [3, 3.6], [5, 2.8]]) { const [x, y] = beam[i], a = -1.25 + hb; F.tube([[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], [0.6, 0.35]); }
    F.paint({ R: 0.8, far: far ? 1 : 0, slope: 1.3, mat: () => pal.tusk });
  }
  const [ex, ey] = cell(4.4, -2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]), F.set(ex + 1, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex + 1, ey, pal.eye), F.set(ex, ey - 1, pal.dark[2]), F.shift(ex + 1, ey - 1, 2);
  F.set(...cell(10, -0.4), pal.skin[1]);
  return { eye: [ex, ey], snout: Hf(10.6, 0.2), tusk: Hf(-2, -12) };
}

function paintHareHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  const ear = (dx, far) => { const a = -1.75 - 0.55 * P.ear; F.begin().poly([[-0.6, -1.6], [1.2, -2.2], [1.6 + Math.cos(a) * 8, Math.sin(a) * 8], [-0.4 + Math.cos(a) * 8.4, Math.sin(a) * 8.4 + 0.4]].map(([x, y]) => Hf(x + dx, y))).paint({ R: 0.9, far: far ? 1 : 0, mat: (x, y) => (Math.hypot(...Hinv(x, y).map((v, i) => v - [dx + Math.cos(a) * 8, Math.sin(a) * 8][i])) < 1.6 ? pal.dark : pal.fur) }); };
  ear(0.8, true);
  F.begin().ellipse(...Hf(1.4, -0.6), 3, 2.6, hb).poly([[2, -2.4], [5, -1.4], [5.8, 0.2], [5.2, 1.6], [2.6, 2], [0, 1.4]].map(([x, y]) => Hf(x, y)));
  F.paint({ R: 1.6, mat: (x, y) => (Hinv(x, y)[1] > 1 ? pal.pale : pal.fur) });
  ear(-0.2, false);
  const [ex, ey] = cell(2.8, -1);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex, ey - 1, pal.dark[2]), F.set(ex + 1, ey, pal.dark[3]);
  F.set(...cell(5.6, 0.2), pal.skin[3]);
  if (P.jaw > 0.2) F.set(...cell(5, 1.6), pal.tusk[6]);
  return { eye: [ex, ey], snout: Hf(6, 0.4), tusk: Hf(5.6, 1.2) };
}

function paintBeaverHead(P, h, pal) {
  const { Hf, Hinv, cell, hb } = h;
  F.begin().ellipse(...Hf(0.8, -2.4), 1.2, 1.1).paint({ R: 0.8, far: 1, mat: () => pal.dark });
  const ja = P.jaw * 0.6;
  F.begin().poly([[2, 1], [6.2, 1.2], [5.8, 2.4], [2.4, 2.6]].map(([x, y]) => turn(x - 2, y - 1, ja)).map(([x, y]) => Hf(x + 2, y + 1))).paint({ R: 0.9, mat: () => pal.pale, lift: -0.04 });
  F.begin().ellipse(...Hf(1.4, -0.4), 3.4, 3, hb).poly([[3, -2.4], [6, -1.4], [7, 0], [6.6, 1.4], [4, 1.8], [1, 1.6]].map(([x, y]) => Hf(x, y)));
  F.paint({ R: 1.8, jag: furJag(0.04), mat: (x, y) => (Hinv(x, y)[0] > 4.6 && Hinv(x, y)[1] > -0.4 ? pal.pale : pal.fur) });
  F.begin().ellipse(...Hf(-0.4, -2.6), 1.2, 1.1).paint({ R: 0.8, mat: () => pal.fur });
  const tt = cell(6.2, 1.6 + P.jaw * 1.2);
  F.set(tt[0], tt[1], pal.tusk[4]), F.set(tt[0], tt[1] + 1, pal.tusk[5]), F.set(tt[0] - 1, tt[1], pal.tusk[3]), F.set(tt[0] - 1, tt[1] + 1, pal.tusk[4]);
  const [ex, ey] = cell(3.4, -1.2);
  if (P.eye === "shut") F.set(ex, ey, pal.dark[1]);
  else F.set(ex, ey, pal.eye), F.set(ex, ey - 1, pal.dark[2]);
  F.set(...cell(7, -0.2), pal.skin[1]), F.set(...cell(6.6, -0.6), pal.skin[3]);
  return { eye: [ex, ey], snout: Hf(7.2, 0.2), tusk: Hf(6.4, 2.4) };
}

export function drawKind(kind, p, o, t) {
  const K = KINDS[kind], pals = PALETTES[kind], bear = kind === "bear", ram = kind === "ram", tiger = kind === "tiger", deer = kind === "deer", small = kind === "hare" || kind === "beaver";
  const pal = typeof o.palette === "object" && o.palette?.fur ? o.palette : pals[o.palette] ?? Object.values(pals)[0];
  const { state, P } = poseOf(kind, o, t), { to: T, from } = K.RIG.frame(P);
  F.clear();
  const legs = Object.fromEntries(["fh", "ff", "nh", "nf"].map((k) => [k, K.RIG.legOf(P, T, k)]));
  paintLeg(K, kind, legs.fh, pal);
  paintLeg(K, kind, legs.ff, pal);
  paintTail(K, kind, P, T, pal, t);
  const h = headFrame(K, P, T);
  const body = spline(K.trunk.map(([x, y]) => T(x, y + (x > -2 && y > -14 ? 0.4 * P.breath : 0))), true, 4);
  F.begin().poly(body).tube([h.NB, h.HJ], bear ? [7, 5.4] : tiger ? [6.4, 5.2] : deer ? [3.4, 2.6] : small ? [3.2, 2.8] : [6.4, 5]);
  const inBody = (x, y) => F.has(x, y);
  if (ram) {
    tufts(F, body, 2, 34, 1.5, 1.4, inBody, 65, 1, 0.3);
    tufts(F, body, 34, 58, 1.6, 1.6, inBody, 66, 1, 0.3);
  } else if (tiger) {
    tufts(F, body, 38, 54, 2.2, 1.1, inBody, 67);
  } else if (deer || small) {
    tufts(F, body, 4, 20, 2.2, 0.8, inBody, 68);
  } else if (bear) {
    tufts(F, body, 8, 28, 2.2, 1.4, inBody, 61);
    tufts(F, body, 36, 54, 2.2, 1.6, inBody, 62);
  } else {
    tufts(F, body, 6, 30, 1.7, () => 1.6 + 2.4 * P.crest, inBody, 63, 0.9, 0.9);
    tufts(F, body, 36, 52, 2.4, 1.2, inBody, 64);
  }
  const sh = bear ? [9, -28] : tiger ? [9, -21] : deer ? [6, -26] : small ? [2, -9] : [6, -21];
  F.bump(...T(...sh), small ? 4 : 7, small ? 3 : 5, bear ? 1.4 : 0.9).bump(...T(bear ? -15 : tiger ? -17 : small ? -7 : -14, bear ? -22 : tiger ? -18 : deer ? -24 : small ? -8 : -18), small ? 4 : 6, small ? 3 : 5, 0.8);
  F.paint({ R: bear ? 6 : small ? 3 : 5, jag: ram ? (x, y) => 0.09 * Math.sin(x * 1.3 + Math.sin(y * 1.1) * 2) * Math.cos(y * 1.2) : furJag(0.04), mat: (x, y) => {
    const [bx, by] = from(x, y);
    if (ram) return pal.fur;
    if (tiger) {
      if (by > -13.6 + saw(bx / 2.2) * 0.8 && bx > -20) return pal.pale;
      const sv = wrap(bx / 5.4 - by * 0.11 + Math.sin(by * 0.5 + bx * 0.2) * 0.1, 1);
      if (bx < 13 && bx > -23 && sv < 0.36 - 0.24 * clamp((by + 24) / 11)) return pal.dark;
      return pal.fur;
    }
    if (deer) return by > -19.4 + saw(bx / 2.4) * 0.6 || (bx < -14.6 && by > -24) ? pal.pale : by < -28.2 + saw(bx / 2) * 0.6 ? pal.dark : pal.fur;
    if (small) return by > (kind === "hare" ? -6.2 : -5) + saw(bx / 2) * 0.5 ? pal.pale : pal.fur;
    if (!bear && by < (bx > 0 ? -24 : -21.5) + saw(bx / 1.7) * 1.2) return pal.dark;
    if (bear && by > -14.5 + saw(bx / 2) * 0.8) return pal.dark;
    return pal.fur;
  } });
  const face = bear ? paintBearHead(P, h, pal) : ram ? paintRamHead(P, h, pal) : tiger ? paintTigerHead(P, h, pal) : deer ? paintDeerHead(P, h, pal) : kind === "hare" ? paintHareHead(P, h, pal) : kind === "beaver" ? paintBeaverHead(P, h, pal) : paintBoarHead(P, h, pal);
  paintLeg(K, kind, legs.nh, pal);
  paintLeg(K, kind, legs.nf, pal);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3 });
  const air = clamp(-P.y / 6), up = clamp(-P.pitch);
  if (o.shadow !== false) softShadow(p, P.x - 2 - up * 8, 0.5, (bear ? 22 : tiger ? 22 : small ? 10 : 17) * (1 - up * 0.35) * (1 - air * 0.3), 2.6, pal.shade, 0.42 * (1 - air * 0.5));
  if (o.flash) {
    G.recolor(() => hex("#ffffff"));
    G.draw(p);
    return;
  }
  G.draw(p);
  if (P.eye !== "shut" && pal.glowK) p.glow(face.eye[0], face.eye[1], 2 + P.glow, pal.glow, pal.glowK * Math.min(1.4, P.glow) * 0.6);
  for (const e of P.events) {
    if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
    if (e.k === "flick" && e.age < 0.5)
      for (let i = 0; i < 3; i++) {
        const [sx] = face.snout, a = -1.2 - rand(e.seed, i) * 1.2, sp = 14 + rand(e.seed, i, 2) * 10, y = -1 + Math.sin(a) * sp * e.age + 50 * e.age * e.age;
        if (y < 0) p.dot(sx + Math.cos(a) * sp * e.age, y, pal.dust[1 + i], 1);
      }
    if (e.k === "slam" && e.age < 0.6) {
      const cx = Math.round(e.x);
      for (const s of [-1, 1]) puff(p, cx + s * (3 + 14 * ease.outCubic(e.age / 0.6)), 0, e.age, 0.6, 71 + s, 4.4, pal.dust, 0);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (rand(11, i) - 0.5) * 2.2, sp = 20 + rand(12, i) * 24, y = -1 + Math.sin(a) * sp * e.age + 90 * e.age * e.age;
        if (y < 0) p.dot(cx + Math.cos(a) * sp * e.age, y, pal.dust[1 + (i % 3)], 1);
      }
    }
  }
  if (P.gore != null && P.gore > -0.01 && P.gore < 0.14 && (kind === "boar" || kind === "ram" || kind === "deer")) {
    const k = clamp(P.gore / 0.14), [tx, ty] = face.tusk;
    for (let i = 0; i < 5; i++) p.dot(tx - i * 0.8, ty + i * 1.4 - k * 3, pal.tusk[6], (1 - k) * (1 - i / 5));
  }
  if (P.snort != null)
    for (let i = 0; i < 2; i++) {
      const k = wrap(t * 2.5 + i * 0.5, 1), [sx, sy] = face.snout;
      p.dot(sx + 1 + k * 5, sy + 1 + k * 1.5, pal.dust[3], (1 - k) * 0.6 * smooth(0.2, 0.5, P.snort));
    }
  if (P.roaring > 0.2) {
    const [mx, my] = face.mouth ?? face.snout;
    for (let i = 0; i < 3; i++) {
      const k = wrap(t * 3 + i / 3, 1);
      p.dot(mx + 2 + k * 10, my + (i - 1) * 2.2 + k * k * 6, pal.tooth ?? pal.tusk[6], (1 - k) * 0.7 * P.roaring);
    }
    for (let i = 0; i < 2; i++) {
      const k = wrap(t * 2 + i * 0.5, 1), R0 = 4 + k * 12;
      for (let a = -0.7; a <= 0.7; a += 0.2) p.dot(mx + Math.cos(a) * R0, my + Math.sin(a) * R0, pal.dust[3], (1 - k) * 0.35 * P.roaring);
    }
  }
  if (pal.breath && !P.roaring)
    for (let i = 0; i < 2; i++) {
      const k = wrap(t / 2.2 + i * 0.5, 1), [sx, sy] = face.snout;
      if (k < 0.5) p.dot(sx + 1 + k * 7, sy - k * 4, pal.dust[3], (1 - k * 2) * 0.5);
    }
  if (pal.embers && state !== "die")
    for (let i = 0; i < 5; i++) {
      const k = wrap(t * 0.7 + i * 0.21, 1), [sx, sy] = T(-14 + i * 6, bear ? -31 : -24.5);
      p.dot(sx + Math.sin(k * 7 + i) * 1.5 - k * 4, sy - k * 12, k < 0.4 ? pal.dark[6] : pal.dark[5], 1 - k);
      p.glow(sx - k * 4, sy - k * 12, 3, pal.glow, 0.3 * (1 - k));
    }
  if (pal.sparks)
    for (let i = 0; i < 4; i++) {
      const sd = Math.floor(t * 9) + i * 17, [sx, sy] = T(-16 + rand(sd, 1) * 28, -27 + rand(sd, 2) * 8);
      if (rand(sd, 3) > 0.45) p.dot(sx, sy, pal.glow, 0.9), p.dot(sx + 1, sy - 1, pal.glow, 0.5);
    }
  if (P.stars != null) {
    const [hx, hy] = h.Hf(2, -9);
    for (let i = 0; i < 3; i++) {
      const a = P.stars * 4 + (i * TAU) / 3;
      p.dot(hx + Math.cos(a) * 5, hy + Math.sin(a) * 1.6, pal.eye, 0.9);
    }
  }
}

const REELS = {
  boar: makeReel([["idle", 4.2], ["walk", 1.6], ["trot", 1.3], ["run", 1.45], ["idle", 0.6], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  ram: makeReel([["idle", 4.2], ["walk", 1.7], ["trot", 1.3], ["run", 1.5], ["idle", 0.6], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  tiger: makeReel([["idle", 5.2], ["walk", 2.3], ["run", 1.32], ["idle", 0.6], ["roar", 1.8], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 2], ["idle", 0.6], ["die", 2.4]]),
  deer: makeReel([["idle", 4.2], ["walk", 1.8], ["trot", 1.4], ["run", 1.26], ["idle", 0.6], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  hare: makeReel([["idle", 4.2], ["walk", 1.5], ["run", 1.36], ["idle", 0.6], ["wind", 0.7], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  beaver: makeReel([["idle", 4.2], ["walk", 2.1], ["run", 1.2], ["idle", 0.6], ["wind", 0.8], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2.2]]),
  bear: makeReel([["idle", 4.8], ["walk", 2.5], ["run", 1.5], ["idle", 0.6], ["roar", 2.4], ["wind", 0.9], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 2], ["idle", 0.6], ["die", 2.4]]),
};
export const ACTIONS = {
  boar: { idle: { loop: true }, walk: { loop: true }, trot: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.2 } },
  bear: { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.4 }, roar: { loop: true } },
  ram: { idle: { loop: true }, walk: { loop: true }, trot: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.2 } },
};
for (const k of ["tiger", "deer", "hare", "beaver"]) ACTIONS[k] = { ...ACTIONS[k === "tiger" ? "bear" : "boar"] };
export const reelAt = (kind, t) => REELS[kind].reelAt(t);
export const REEL_LEN = { boar: REELS.boar.REEL_LEN, bear: REELS.bear.REEL_LEN, ram: REELS.ram.REEL_LEN };
export const gaitFor = (kind, speed) => (kind === "bear" || kind === "tiger" ? (speed < 30 ? "walk" : "run") : kind === "hare" || kind === "beaver" ? (speed < 24 ? "walk" : "run") : speed < 18 ? "walk" : speed < 45 ? "trot" : "run");
export const groundSpeed = (kind, state, speed = null) => gaitSpeed(KINDS[kind].gaits[state], speed);
export function poseOf(kind, o, t) {
  const K = KINDS[kind];
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = REELS[kind].reelAt(t);
  if (state === "move") state = gaitFor(kind, o.speed ?? 20);
  if (state === "trot" && !K.gaits.trot) state = "run";
  if (!K.ACT[state]) state = "idle";
  const P = base(K);
  K.ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P, st };
}

export const boarFx = beastFx(
  {
    name: "Boar",
    desc: "A wild boar in every action: rooting in the dirt, walking, trotting, charging, pawing the ground and snorting, the goring toss of its tusks, hurt, dazed and dead on its side.",
    tags: ["critter", "beast", "boar", "quadruped", "loop"],
    size: [120, 92],
    origin: [50, 84],
    duration: REELS.boar.REEL_LEN,
    options: { palette: "wild", seed: 1 },
  },
  (p, o, t) => drawKind("boar", p, o, t),
);
export const bearFx = beastFx(
  {
    name: "Bear",
    desc: "A bear in every action: swaying and sniffing the wind, the lumbering walk, a gallop, rearing up roaring and coming down with both paws, a roar on all fours, hurt, dazed and dead on its belly.",
    tags: ["critter", "beast", "bear", "quadruped", "loop"],
    size: [120, 92],
    origin: [50, 84],
    duration: REELS.bear.REEL_LEN,
    options: { palette: "grizzly", seed: 1 },
  },
  (p, o, t) => drawKind("bear", p, o, t),
);

export const ramFx = beastFx(
  {
    name: "Ram",
    desc: "A ram in a heavy fleece, horns curled round: grazing, walking, trotting, charging, pawing the ground and lowering its head, the butt, hurt, dazed and dead on its side.",
    tags: ["critter", "beast", "ram", "quadruped", "loop"],
    size: [120, 92],
    origin: [50, 84],
    duration: REELS.ram.REEL_LEN,
    options: { palette: "storm", seed: 1 },
  },
  (p, o, t) => drawKind("ram", p, o, t),
);

const more = (kind, name, desc, size = [120, 92], origin = [50, 84]) => beastFx({ name, desc, tags: ["critter", "beast", kind, "quadruped", "loop"], size, origin, duration: REELS[kind].REEL_LEN, options: { palette: "wilds", seed: 1 } }, (p, o, t) => drawKind(kind, p, o, t));
export const tigerFx = more("tiger", "Tiger", "A tiger in every action: the tail's tip twitching, a slow blink, its stalking walk, a gallop, the crouch with the haunches working, the pounce forepaws high and down claws first, a snarl, hurt, dazed and dead on its belly.");
export const deerFx = more("deer", "Deer", "A deer: grazing, walking, trotting, bounding, lowering its antlers pawing the ground, the charge, hurt, dazed and dead on its side.");
export const hareFx = more("hare", "Hare", "A hare: ears up, bounding slow and fast, flattening before its spring, the lunge, hurt, dazed and dead on its side.");
export const beaverFx = more("beaver", "Beaver", "A beaver: gnawing, waddling on short legs, its flat scaled tail behind, the lunge with its orange teeth bared, hurt, dazed and dead.");

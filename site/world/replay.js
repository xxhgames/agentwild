const {Beast, BEASTS, STANDERS, SKILL_FX, SKILL_PAL, TINT} = await import('./beasts.js' + new URL(import.meta.url).search);
const {runeSvg} = await import('./runes-art.js' + new URL(import.meta.url).search);
const {KitBeast, KIN} = await import('./kin.js' + new URL(import.meta.url).search);

const W = 320, H = 160, GROUND = 136, S = 3, RX0 = W / 2;
const LOOKS = [['#f2c9a0', '#3e8ee8', '#2b3a55'], ['#e0ac7e', '#e8553e', '#3b2f2f'], ['#c68863', '#47c26b', '#2e3b2e'], ['#8d5a3b', '#e8a23e', '#3a3226'],
  ['#f2c9a0', '#b45be0', '#2d2440'], ['#e0ac7e', '#38c9c0', '#21363a'], ['#c68863', '#e85bb0', '#3a2433'], ['#8d5a3b', '#8ac43e', '#2b3320'],
  ['#f2c9a0', '#7a6cf0', '#26244a'], ['#e0ac7e', '#d4d4d4', '#333333'], ['#c68863', '#c94f4f', '#2f2020'], ['#8d5a3b', '#4fb0e8', '#1f2d3a'],
  ['#f2c9a0', '#e8c547', '#3a3420'], ['#e0ac7e', '#5fd08a', '#203a2a'], ['#c68863', '#ff8a5c', '#3a2a20'], ['#8d5a3b', '#9c7cf0', '#2a2240'],
  ['#f2c9a0', '#2fbfa0', '#1f3530'], ['#e0ac7e', '#f06b8a', '#3a2028']];
const GRADE_GLOW = {iron: '#9aa3ad', silver: '#d9e2ec', gold: '#f2c94c', starlit: '#b48cff', lord: '#ff3b3b'};

const MOB_ART = {
  hog: {p: {d: '#6e4038', p: '#b97a6a', n: '#e8a8a0', k: '#1a1010', w: '#f4efe0'}, a: [
    '......dddddd....', '....dppppppppd..', '..dpppppppppppd.', '.npkpppppppppppd', 'nnppppppppppppp.', 'wnppppppppppppd.', '.dppppppppppppd.', '..dpppppppppdd..', '...dd.dd..dd.dd.', '...dd.dd..dd.dd.']},
  deer: {p: {a: '#e8d8b0', b: '#a8743e', k: '#1a1010', n: '#3a2418', w: '#f4efe0', l: '#7a5228', h: '#2a1a10'}, a: [
    '..a...a.........', '..aa.aa.........', '...aaa..........', '..bbbb..........', '.kbbbb..........', 'nbbbbb..........', '..bbbbbbbbbbbb..', '...bbbbbbbbbbbbw',
    '...bbbbbbbbbbbb.', '...lbbbbbbbbbbl.', '...l.l.....l.l..', '...l.l.....l.l..', '...l.l.....l.l..', '...h.h.....h.h..']},
  fox: {p: {o: '#e8742e', k: '#1a1010', n: '#2a1a10', w: '#f4efe0'}, a: [
    '..o.o...........', '..ooo...........', '.koooo..........', 'nooooo....ooo...', '..ooooooooooooo.', '...oooooooooowww', '...ooooooooo..ww', '...wwwwwwww.....', '...o.o....o.o...', '...k.k....k.k...']},
  beaver: {p: {b: '#8a5a34', k: '#1a1010', n: '#2a1a10', w: '#f4efe0', t: '#4a3020', d: '#5a3a22'}, a: [
    '...bbbbb..........', '..bbbbbbbb........', '.kbbbbbbbbb.......', 'nbbbbbbbbbbbb.....', 'wbbbbbbbbbbbbbtttt', '.bbbbbbbbbbbbbtttt', '..bbbbbbbbbbb.ttt.', '...dd....dd.......']},
  tiger: {p: {o: '#e8842e', k: '#1a1010', w: '#f4efe0', n: '#2a1a10'}, a: [
    '..o..o..........', '..oooo..........', '.kooooo.........', 'nwoooookookookoo', '.wwoooookookooko', '..oooooooooooooo', '...wwwwwwwwwwww.', '...oo.oo..oo.oo.', '...kk.kk..kk.kk.']},
  polar: {p: {w: '#eef2f6', g: '#b8c4d0', k: '#1a1010', n: '#2a2a30'}, a: [
    '..ww............', '.wwww...........', 'kwwwwwwwwwwww...', 'nwwwwwwwwwwwwww.', '.wwwwwwwwwwwwwww', '..wwwwwwwwwwwwwg', '..gwwwwwwwwwwwg.', '..ww.ww...ww.ww.', '..gg.gg...gg.gg.']},
  zombie: {p: {h: '#2e4a24', f: '#7fae5c', k: '#c8203a', c: '#5a6b8c', t: '#3a4560', p: '#4a3f35', s: '#2a2420'}, a: [
    '....hhhh....', '...hhhhhh...', '...ffffff...', '...kffff....', '...ffffff...', '....ffff....', 'ffccccccc...', 'ff.cctccc...', '...ccccct...', '...cccccc...', '...pp..pp...', '...pp..pp...', '...pp..pp...', '..ss...ss...']},
  skeleton: {p: {f: '#e8e2cc', k: '#1a1010', g: '#a8a290'}, a: [
    '...ffff.....', '..ffffff....', '..kffkff....', '..ffffff....', '...ffff.....', '....ff......', '.ffffffff...', 'f.fgfgfg.f..', 'f.ffffff.f..', '...fgfg.....', '...f..f.....', '...f..f.....', '...f..f.....', '..ff..ff....']},
  ghost: {p: {g: '#cfe4ff', b: '#9fbce8', k: '#1a2440'}, a: [
    '....gggg....', '..gggggggg..', '.gggggggggg.', '.gkkggkkggg.', '.gggggggggg.', '.ggggkkgggg.', '.gggggggggg.', '.bgggggggggb', '.bggggggggb.', '.b.gb.gb.gb.']},
  vampire: {p: {h: '#14101a', f: '#e8dcd8', k: '#c8203a', c: '#1d1620', r: '#a8182e', p: '#2a2030', s: '#100c14'}, a: [
    '....hhhh....', '...hhhhhh...', '...hfffff...', '...kffff....', '...ffffff...', '.rcccffcccr.', 'rcccccccccr.', 'rccccrcccccr', 'rcccccccccr.', '.rccccccccr.', '..cpp..ppc..', '...pp..pp...', '...pp..pp...', '..ss...ss...']},
  chief: {p: {m: '#8a8f9c', w: '#f4efe0', f: '#5f8a3e', k: '#e8c547', t: '#f4efe0', c: '#5a3a22', b: '#3a2a1a', a: '#b8c2cf', h: '#6e4a2a', p: '#4a3020', s: '#2a1a10'}, a: [
    'w..mmmmmm..w....', 'ww.mmmmmm.ww....', '.wmmmmmmmmw.....', '..ffffffff......', '..fkfffkff......', '..ffffffff......', '..fttfftff......', '...ffffff.......', '.ccccccccccc....', 'fcccbbbcccccf...',
    'fccccccccccchaa.', 'f.cccccccccchaaa', 'f.ccccccccc.haa.', '..ccccccccc.h...', '..pppp.pppp.h...', '..pppp.pppp......', '..pppp.pppp......', '.ssss..ssss.....']},
};
Object.assign(MOB_ART, {
  hare: {p: {b: '#c8b08a', w: '#f4efe0', k: '#1a1010', n: '#e8a8a0'}, a: ['.bb.........', '.bb.........', '.bb.........', 'bbbb........', 'kbbbbbbbbb..', 'nbbbbbbbbbbw', '..bbbbbbbbww', '..b.b...b.b.']},
  slime: {p: {g: '#5fd06a', l: '#8fe8a0', d: '#3ea852', k: '#1a2a1a'}, a: ['....llll....', '..lggggggl..', '.gggggggggg.', 'gkgggkgggggg', 'gkgggkgggggg', 'gggggggggggg', 'gggkkkgggggd', 'dddddddddddd']},
  wolf: {p: {g: '#8a8f9c', l: '#c8ccd4', k: '#1a1010', y: '#e8c547', d: '#5a5e68'}, a: [
    '..g.g...........', '..ggg...........', '.yggg...........', 'kgggg.......ddd.', '.lgggggggggggggd', '..lggggggggggg.d', '..lgggggggggg...', '...llllllllll...', '...g.g....g.g...', '...d.d....d.d...']},
  spider: {p: {b: '#2a2228', r: '#c8203a', w: '#e8e2cc', l: '#1a1418'}, a: [
    '......bbbbbbbb..', '..r..bbbbbbbbbb.', '.bbbbbbbrrbbbbbb', 'rbbbbbbbbbbbbbbb', 'wbbbbbbbbbbbbbb.', '.lbllbllbllb....', 'l.l.l.l.l.l.l...', 'l..l..l..l..l...']},
  ram: {p: {w: '#e8e2d4', f: '#6e5a48', h: '#a89878', k: '#1a1010', d: '#3a2e24'}, a: [
    '.hhh............', 'h..hh...........', 'h.ffh...........', '.kff.wwwwwwwww..', '.ffwwwwwwwwwwwww', '..wwwwwwwwwwwwww', '...wwwwwwwwwwww.', '...ff.ff..ff.ff.', '...ff.ff..ff.ff.', '...dd.dd..dd.dd.']},
  golem: {p: {s: '#8d8a82', l: '#9c9990', d: '#6d6a64', m: '#5c8a3a', e: '#7fe3ff'}, a: [
    '....mmmmm.....', '....sssss.....', '....esses.....', '....sssss.....', '.lllssssslll..', 'lllsssssssslll', 'lll.sssess.lll', 'ss..sssss...ss', 'ss..sssss...ss', 'll..sssss...ll',
    '....dd..dd....', '....dd..dd....', '....dd..dd....', '...ddd..ddd...']},
  scorpion: {p: {o: '#8a4a2a', d: '#6e3a20', k: '#1a1010'}, a: [
    '..........oo....', '...........oo...', '............o...', '.oo........o....', 'oo.o.......o....', 'oo..oooooooo....', '.okoooooooooo...', '..oooooooooo....', '..d.d.d.d.d.d...']},
  imp: {p: {r: '#d4382e', d: '#6e1a14', y: '#f2c94c', w: '#f4efe0', o: '#ffb02e'}, a: [
    '.w......w...', '.ww.rrr.w...', '...rrrrr....', '...yrrrr....', '...rrrrr....', 'dd..rrr..dd.', 'ddd.rrrr.ddd', '.ddrrrrrrdd.', 'o.rrrrrrr...', 'oo.rrrrr....', '...rr.rr....', '...rr.rr....', '..dd..dd....']},
  lich: {p: {h: '#3a2a5a', f: '#c8c2ac', k: '#7fe3ff', g: '#e8c547', p: '#b48cff', s: '#3a3428'}, a: [
    'k...g.g.g...', 'kk.ggggg....', 's..hhhhhhh..', 's..hfffffh..', 's..hkffkfh..', 's..hfffffh..', 's...hhhhh...', 'shhhhhhhhh..', 'sfhhphhhhhf.', 's.hhphhhhh..', 's.hhphhhhh..',
    's.hhphhhhhh.', 's.hhhhhhhhhh', 's.hhhhhhhhhh']},
  gargoyle: {p: {s: '#6e6684', d: '#4a4458', e: '#ff6b3d', l: '#3a3446'}, a: [
    '..d.......ll....', '..dd.....llll...', '.ssss...lllll...', '.essss.lll.ll...', 'sssss.lll..l....', '.ssss.ll........', '..ssssssss......', '.ssssssssss.....', 'dsdsssssssd.....',
    'd.ssssssss......', '...ssssss.......', '...ss..ss.......', '...ss..ss.......', '..ll..ll........']},
});
for (const art of Object.values(MOB_ART)) { const w = Math.max(...art.a.map(r => r.length)); art.a = art.a.map(r => r.padEnd(w, '.')); }
const FALCON_ART = {p: {b: '#6e5a48', w: '#e8dcc8', k: '#1a1010', y: '#e8c547'}, a: ['b......b', 'bb....bb', '.bbwwbb.', '..kwwy..', '...ww...']};

function agentArt(side, d = null) {
  const [skin, shirt, pants] = LOOKS[(side.look ?? 0) % LOOKS.length], lord = side.hero === 'lord';
  const p = {h: lord ? '#14101a' : '#3a2a1e', f: skin, k: lord ? '#ff3b3b' : '#1a1010', c: lord ? '#2a0a10' : shirt, p: pants, s: '#2a2420', o: '#e8d8b0', w: '#c8ccd4', d: '#6e4a2a', r: '#a8182e',
    ...(d ? {h: d.hood ?? d.hair, f: d.skin, c: d.shirt, p: d.pants, s: d.boots} : {})};
  const a = [
    lord ? 'o......o....' : '............', lord ? 'oo.hhhh.oo..' : '....hhhh....', '...hhhhhh...', '....ffffh...', '....ffkf....', '....ffff....', '.....ff.....',
    '...cccccc...', '..fccccccf..', '..fccccccf..', '...cccccc...', '...pp..pp...', '...pp..pp...', '...pp..pp...', '..ss...ss...'];
  if (lord) { a[7] = '.rcccccccr..'; a[8] = 'rfccccccfr..'; a[9] = 'r.fccccccf..'.slice(0, 12); }
  const wpn = {blade: ['', '', '', '', '', '', '..........w.', '..........w.', '..........w.', '.........ddd'], cleaver: ['', '', '', '', '', '.........ww.', '.........www', '.........www', '..........d.', '..........d.'],
    spear: ['..........w.', '..........w.', '.........www', '..........d.', '..........d.', '..........d.', '..........d.', '..........d.', '..........d.', '..........d.'],
    bow: ['', '', '', '', '.........d..', '..........d.', '...........d', '...........d', '..........d.', '.........d..'],
    dagger: ['', '', '', '', '', '', '', '..........w.', '..........w.', '.........ddd'], maul: ['', '', '', '', '.........www', '.........www', '.........www', '..........d.', '..........d.', '..........d.']}[side.weapon] ?? null;
  const rows = a.map(r => r.split(''));
  if (wpn) wpn.forEach((r, i) => [...r].forEach((ch, x) => { if (ch !== '.' && rows[i]) rows[i][x] = ch; }));
  return {p, a: rows.map(r => r.join('')), flip: false};
}

function draw(ctx, art, x, y, {flip = false, white = 0, alpha = 1} = {}) {
  const h = art.a.length, w = art.a[0].length;
  ctx.globalAlpha = alpha;
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const ch = art.a[r][c];
    if (ch === '.') continue;
    ctx.fillStyle = white > 0.5 ? '#ffffff' : art.p[ch];
    ctx.fillRect(Math.round(x + (flip ? w - 1 - c : c) * S), Math.round(y - (h - r) * S), S, S);
  }
  ctx.globalAlpha = 1;
}
const sizeOf = art => [art.a[0].length * S, art.a.length * S];

const ROLE_DRESS = {
  woodcutter: {boots: '#4a3020', belt: '#3b2a1e', plaid: true, beard: true, sleeve: 5},
  miner: {boots: '#2c2b30', bib: true, gloves: '#6b4a2e', sleeve: 4},
  hunter: {boots: '#4a3220', belt: '#2e2116', vest: '#6b4a2e', wraps: '#4a3220', hood: '#3f6a3c', sleeve: 6},
  builder: {boots: '#6a4020', belt: '#5a3a20', apron: '#8a5a32', sleeve: 3},
  farmer: {boots: '#5a3a22', pants: '#3e5c8a', bib: true, sleeve: 5},
};
const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
function dressOf(side, X) {
  const d = dressBody(side, X);
  return SHIELD_PIX[side.offhand] ? {...d, shield: SHIELD_PIX[side.offhand]} : d;
}
const SHIELD_PIX = {
  buckler: {a: ['.rrrr.', 'rffffr', 'rffgfr', 'rffffr', '.rrrr.'], pal: {r: '#5a3a20', f: '#a8743e', g: '#e8c547'}},
  kite: {a: ['rrrrrr', 'rffwfr', 'rwwwwr', 'rffwfr', '.rfwr.', '.rffr.', '..rr..'], pal: {r: '#9aa1ac', f: '#3e5c8a', w: '#e8eef5'}},
  tower: {a: ['rrrrrr', 'rffffr', 'rffffr', 'rfggfr', 'rffffr', 'rffffr', 'rffffr', 'rrrrrr'], pal: {r: '#9aa1ac', f: '#6e4a28', g: '#e8c547'}},
  spiked: {a: ['w.rr.w', '.rffr.', 'rfwwfr', 'rfwwfr', '.rffr.', 'w.rr.w'], pal: {r: '#5d636d', f: '#9aa1ac', w: '#f4f7fb'}},
};
function dressBody(side, X) {
  const look = (side.look ?? 0) % 18, [skin, shirt, pants] = X.LOOK_COLORS[look], hair = X.HAIR[look % 6];
  if (side.hero === 'lord') {
    const rank = X.LORD[side.rank] ? side.rank : 5, L = X.LORD[rank];
    const plate = shade(L.armor, 1.3);
    return {lord: L, rank, skin: shade('#9a8f9c', 0.85 + (look % 4) * 0.05), hair: '#151116', shirt: plate, pants: shade(plate, 0.8), boots: '#0e0c10', belt: shade(plate, 0.6), metal: L.accent, sleeve: 11, eyes: '#ff2a2a'};
  }
  if (side.hero && X.METAL[side.hero]) {
    const r = ROLE_DRESS[side.role] ?? {boots: '#3a2a20', belt: '#3b2a1e', sleeve: 5};
    return {...r, role: ROLE_DRESS[side.role] ? side.role : null, grade: side.hero, skin, hair, shirt, pants: r.pants ?? pants, metal: X.METAL[side.hero]};
  }
  return {skin, hair, shirt: X.PLAIN.shirt[Math.floor(look / 3) % 6], pants: X.PLAIN.pants[look % 3], boots: '#3a2a20', belt: '#b39b6a', sleeve: 3};
}
const TONE = [1.16, 1, 0.8, 0.62];
function wornAt(d, P, part, c, r) {
  if (part === P.face) {
    if (c === 14 && r === 4) return d.eyes ?? '#24222b';
    if (d.beard && (r === 6 || (r === 5 && c === 13))) return d.hair;
    return c === 14 && r === 6 ? shade(d.skin, 0.72) : d.skin;
  }
  if (part === P.head) return d.hood ?? (r <= 2 || c <= 11 ? d.hair : d.skin);
  if (part === P.neck) return d.skin;
  if (part === P.chest || part === P.waist) {
    if (d.lord && (r <= 7 || (r === 11 && c >= 13))) return d.metal;
    if (r >= 17) return d.bib ? d.pants : d.belt;
    if (d.apron && c >= 14) return d.apron;
    if (d.vest && c <= 13) return d.vest;
    if (d.bib && r >= 10 && c >= 13) return d.pants;
    return d.plaid && (c % 3 === 2 || r % 3 === 2) ? shade(d.shirt, 0.74) : d.shirt;
  }
  if (part === P.upperN || part === P.upperF || part === P.elbowN || part === P.elbowF) return d.shirt;
  if (part === P.foreN || part === P.foreF) {
    if (d.lord && r === 18) return d.metal;
    if (d.sleeve >= 9) return d.shirt;
    if (d.wraps) return d.wraps;
    return d.grade && d.grade !== 'iron' && r <= 16 ? d.metal : d.skin;
  }
  if (part === P.handN || part === P.handF) return d.lord ? shade(d.shirt, 0.8) : d.gloves ?? d.skin;
  if (part === P.shinN || part === P.shinF) return r >= 33 ? d.boots : d.wraps && r <= 30 ? d.wraps : d.pants;
  if (part === P.footN || part === P.footF) return d.boots;
  if (d.lord && (part === P.kneeN || part === P.kneeF)) return d.metal;
  return d.pants;
}
const HATS2 = {
  woodcutter: {a: ['....P....', '..RRRRR..', '.RRRRRRR.', '.rrrrrrr.'], pal: (M, g) => ({R: '#b0413a', r: '#8a2f2a', P: g === 'iron' ? '#ece6da' : M})},
  miner: {a: ['...HHH...', '..HHHHH..', '.HHHHHHbl', '.hhhhhhhh'], pal: (M, g) => { const H = {iron: '#5c544c', silver: '#9aa3ad', gold: '#c9a23a', starlit: '#5a3f9a'}[g] ?? '#5c544c'; return {H, h: shade(H, 0.8), b: '#3a3a3e', l: '#fff2a8'}; }},
  hunter: {a: ['..GGGGG..', '.GGGGGGGm', 'GG.......', 'GG.......', 'G........'], pal: (M, g) => ({G: '#3f6a3c', m: g === 'iron' ? '#3f6a3c' : M})},
  builder: {a: ['...YmY...', '..YYmYY..', '.YYYYYYY.', '.yyyyyyyyy'], pal: (M, g) => ({Y: '#f2b632', y: shade('#f2b632', 0.85), m: g === 'iron' ? shade('#f2b632', 0.8) : M})},
  farmer: {a: ['....SSS....', '...SSSSS...', '...BBBBB...', 'DSSSSSSSSSD'], pal: (M, g) => ({S: '#e3c46a', D: shade('#e3c46a', 0.82), B: g === 'iron' ? '#b0413a' : M})},
};
const PAD = {a: ['.MMM', 'MMMM', 'dddd'], lord: ['.a.a.', 'AAAAA', 'AAAAA', 'aaaaa']};

const RING_SKY = {meadow: ['#2a3e5c', '#5e8ab0'], forest: ['#1c2c28', '#3e6450'], highlands: ['#2a2e3a', '#6a7488'], ashlands: ['#2a1414', '#6e3a2a'], ruins: ['#1a1428', '#4a3a6e'], camp: ['#2a3e5c', '#5e8ab0']};
const RING_GROUND = {meadow: ['#4f8a3a', '#3e6e2e'], forest: ['#2e5a2a', '#244a22'], highlands: ['#6a6a5a', '#54544a'], ashlands: ['#4a3a34', '#3a2c28'], ruins: ['#3a3446', '#2c2838'], camp: ['#8a7a5a', '#6e6248']};
function stage(ctx, ring, t) {
  const [top, low] = RING_SKY[ring] ?? RING_SKY.meadow, [g1, g2] = RING_GROUND[ring] ?? RING_GROUND.meadow;
  for (let y = 0; y < GROUND; y += 4) { ctx.fillStyle = y < GROUND / 2 ? top : low; ctx.fillRect(0, y, W, 4); }
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 22; i++) ctx.fillRect((i * 37 + 11) % W, (i * 23 + 5) % (GROUND / 2), 1, 1);
  ctx.fillStyle = g1; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = g2;
  for (let x = 0; x < W; x += 6) ctx.fillRect(x + ((x / 6) % 2) * 3, GROUND + 3 + ((x * 7) % 15), 3, 2);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, GROUND, W, 1);
  ctx.fillStyle = ring === 'ashlands' || ring === 'ruins' ? '#ff8a5c' : '#bfe6a0';
  for (let i = 0; i < 9; i++) ctx.fillRect((i * 53 + t / 40) % W, (i * 17 + t / 70) % GROUND, 1, 1);
}

const PX = new URL('./pixelfx/', import.meta.url).href;
let core = null;
const mods = new Map();
const fxMod = id => { if (!mods.has(id)) mods.set(id, import(`${PX}fx/${id}.js`)); return mods.get(id); };
const MOVES = {blade: ['melee/sword-slash', 'melee/heavy-cleave'], cleaver: ['melee/heavy-cleave', 'melee/heavy-cleave'], spear: ['melee/spear-sweep', 'melee/thrust'],
  dagger: ['melee/dagger-flurry', 'melee/thrust'], maul: ['melee/hammer-smash', 'melee/hammer-smash'], bow: ['moves/arrow-shot', 'moves/arrow-shot'], none: ['melee/uppercut', 'melee/uppercut']};
const ECHO = 'melee/double-slash', MERC = 'melee/thrust';
const FX = {claw: 'melee/claw-swipe', spark: 'impacts/hit-spark', crit: 'impacts/crit-hit', block: 'impacts/shield-block', parry: 'impacts/parry', heal: 'holy/heal',
  drink: 'nature/healing-bloom', thorns: 'nature/thorns', stun: 'status/stunned', feather: 'holy/feather-burst', poof: 'spawn/poof', dark: 'shadow/dark-explosion',
  coins: 'spawn/coin-drop', beam: 'pickups/loot-beam', collect: 'pickups/collect-burst', soul: 'spawn/soul-rise',
  ghost: 'shadow/shadow-tendrils', summon: 'spawn/summon-rise', bolt: 'lightning/lightning-strike'};
const GHOST = '#a6ffe0';
const RED = ['#14040a', '#3a0a14', '#6a101c', '#a01824', '#d42a30', '#ff5a50', '#ff9a8a', '#ffe6de'];
const BEAMS = {treasured: ['#1e1206', '#4a2c08', '#86520c', '#c48412', '#f0b424', '#ffe066', '#fff6c4', '#ffffff'], mythic: ['#1e0804', '#4a1406', '#86260c', '#c43e12', '#ff6b3d', '#ff9a6a', '#ffd6bc', '#ffffff'],
  set: ['#04140a', '#0a3418', '#11562a', '#1c8a40', '#2fc45e', '#7fe39a', '#d0f7dc', '#ffffff']};
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
function paletteOf(side, merc = false) {
  const lord = side.hero === 'lord', [, shirt, pants] = LOOKS[(side.look ?? 0) % LOOKS.length];
  const body = merc ? '#8a8f9c' : lord ? '#3a2a40' : shirt, legs = merc ? '#4a4e58' : lord ? '#1d1620' : pants;
  return {A: mix(body, '#ffffff', 0.35), B: body, C: mix(body, '#000000', 0.25), D: mix(body, '#000000', 0.45), E: mix(legs, '#ffffff', 0.15), F: legs, G: mix(legs, '#000000', 0.3),
    J: mix(legs, '#000000', 0.55), m: lord ? '#ff3b3b' : GRADE_GLOW[side.hero] ?? '#e8c547'};
}
function remapOf(pal) {
  const from = core.DUMMY_PAL, map = new Map(), white = new Map(), red = new Map();
  for (const [k, v] of Object.entries(pal)) if (from[k]) {
    map.set(core.hex(from[k]) >>> 0, core.hex(v) >>> 0);
    white.set(core.hex(from[k]) >>> 0, core.hex(mix(v, '#ffffff', 0.85)) >>> 0);
    red.set(core.hex(from[k]) >>> 0, core.hex(mix(v, '#ff2040', 0.55)) >>> 0);
  }
  return {map, white, red};
}
function recolour(frame, m) {
  const C = frame.color;
  for (let i = 0; i < C.length; i++) { const c = C[i]; if (c) { const to = m.get(c >>> 0); if (to !== undefined) C[i] = to; } }
}
function dresser(d) {
  const P = core.PART, nums = new Map(), N = hex => { let v = nums.get(hex); if (v === undefined) nums.set(hex, (v = core.hex(hex) >>> 0)); return v; };
  const KEY = {A: 0, B: 1, C: 2, D: 3, E: 0, F: 1, G: 2, J: 's', m: 'm'};
  const tones = new Map(Object.entries(core.DUMMY_PAL).filter(([k]) => k in KEY).map(([k, v]) => [core.hex(v) >>> 0, KEY[k]]));
  const flash = (hex, s) => (s.white > 0 ? mix(hex, '#ffffff', 0.85) : s.red > 0 ? mix(hex, '#ff2040', 0.55) : s.dim ? mix(hex, '#0d0a16', 0.6) : s.ghost ? mix(hex, GHOST, 0.62) : hex);
  const shaded = new Map();
  const tone = (base, t) => { const k = base + t; let v = shaded.get(k); if (v === undefined) shaded.set(k, (v = t === 'm' ? base : shade(base, t === 's' ? 0.55 : TONE[t]))); return v; };
  const skin = s => (r, i) => {
    const c = r.color[i], t = tones.get(c >>> 0), part = r.part[i];
    if (t === undefined || part === P.weapon || part === P.offWeapon) return c;
    const src = r.src[i], col = src >= 0 ? src % 24 : -1, row = src >= 0 ? (src / 24) | 0 : -1;
    const base = t === 'm' ? d.metal ?? d.shirt : d.wear ? d.wear(P, part, col, row) : wornAt(d, P, part, col, row);
    const hex = tone(base, t);
    return s.white > 0 || s.red > 0 || s.dim || s.ghost ? N(flash(hex, s)) : N(hex);
  };
  const M = d.metal, hat = d.hat ?? (d.role && HATS2[d.role]), hatPal = d.hat ? d.hat.pal : hat && hat.pal(M, d.grade);
  const padPal = d.pad ? d.pad.pal : d.lord ? {A: shade(d.shirt, 1.2), a: M} : M && d.grade ? {M, d: shade(M, 0.7)} : null;
  const caped = d.cape ? d.cape : d.lord ? d.lord.cape : d.grade === 'gold' ? '#8e2b2b' : d.grade === 'starlit' ? '#2b2160' : null;
  function gear(frame, act, flip, s, t, layer) {
    if (s.down && s.alpha < 0.5) return;
    const q = act.pose, J = core.skeleton(q).joints, rx = Math.round(q.x ?? 0), ry = Math.round(q.y ?? 0), BX = Math.round(act.at ?? 0) + (flip ? -rx : rx), BY = (act.ground ?? GROUND) + ry;
    const at = (x, y, hex) => {
      const px = flip ? BX - Math.round(x) - 1 : BX + Math.round(x), py = BY + Math.round(y);
      if (px >= 0 && py >= 0 && px < frame.w && py < frame.h) frame.color[py * frame.w + px] = N(flash(hex, s));
    };
    const sprite = (rows, pal, x, y) => { const mid = Math.floor(rows[0].length / 2); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = pal[row[i]]; if (col) at(Math.round(x) + i - mid, Math.round(y) - (rows.length - 1 - j), col); } }); };
    const pauldron = sh => {
      if (!padPal || (!d.lord && !d.pad && d.grade === 'iron')) return;
      sprite(d.pad ? d.pad.a : d.lord ? PAD.lord : PAD.a, padPal, sh[0], sh[1] + 1);
      if (d.grade === 'gold') at(sh[0], sh[1] - 1, '#c8323a');
      if (d.grade === 'starlit') { at(sh[0], sh[1] - 2, '#f4ecff'); at(sh[0], sh[1] - 3, '#f4ecff'); }
    };
    const near = J.shoulderN[2] >= J.shoulderF[2] ? J.shoulderN : J.shoulderF, far = near === J.shoulderN ? J.shoulderF : J.shoulderN;
    if (layer === 'back') {
      if (caped) {
        const top = Math.round(Math.min(J.shoulderN[1], J.shoulderF[1])) + 1, bot = Math.round((J.kneeN[1] + J.kneeF[1]) / 2) + 2, front = Math.round(J.chest[0]) + 1;
        const sway = Math.sin(t / 380) * 1.2, edge = d.lord ? d.lord.accent : M;
        for (let y = top; y <= bot; y++) {
          const f = (y - top) / Math.max(1, bot - top), back = Math.round(J.chest[0] - 5 - f * 4 + sway * f);
          for (let x = back; x <= front; x++) {
            if (d.lord && y >= bot - 1 && (x + y) % 2) continue;
            at(x, y, x === back || y === bot ? edge : d.grade === 'starlit' && (x * 7 + y * 13) % 17 === 0 ? '#e9dcff' : caped);
          }
        }
      }
      pauldron(far);
      if (d.wings) sprite(d.wings.a[Math.floor(t / 170) % 2], d.wings.pal, J.chest[0] - 8, J.chest[1] + 2);
      if (d.tail) sprite(d.tail.a, d.tail.pal, J.pelvis[0] - 4, J.pelvis[1] + 2);
      return;
    }
    const h = J.head, c = J.crown;
    if (d.lord) {
      const n = 2 + (d.rank - 5);
      for (const sg of [-1, 1]) for (let i = 0; i < n; i++) {
        const x = h[0] + sg * (2 + Math.floor(i * 0.7)), y = c[1] + 1 - i, col = i === n - 1 ? M : '#d9cdb8';
        at(x, y, col); if (i === 0) at(x - sg, y, col);
      }
      if (d.rank === 8) {
        for (let dx = -4; dx <= 4; dx++) at(h[0] + dx, c[1] - 4 + (Math.abs(dx) === 4 ? 1 : 0), '#0b0a0e');
        for (let i = 0; i < 3; i++) at(h[0] + Math.round(Math.cos(t / 400 + i * 2.1) * 4), c[1] - 4, M);
      }
    } else if (hat) sprite(hat.a, hatPal, h[0], c[1] + 1);
    if (d.shield && J.handF) sprite(d.shield.a, d.shield.pal, J.handF[0] + 1, J.handF[1] + Math.floor(d.shield.a.length / 2));
    if (d.grade === 'starlit') for (let i = 0; i < 5; i++) { const a = t / 600 + (i * Math.PI * 2) / 5; at(h[0] + Math.cos(a) * 4, c[1] - 4 + Math.sin(a), '#efe6ff'); }
    pauldron(near);
  }
  return {skin, gear};
}
const standing = weapon => ({meta: {duration: 3600, loop: false, actor: 2}, act: {poses: [[0, {...core.READY, ...(weapon ? {weapon} : {})}]]}, draw() {}});
const reachOf = mod => mod.act?.target?.x ?? mod.act?.targets?.[0]?.x ?? 60;
const WEAPON = {blade: 'sword', cleaver: 'greatsword', spear: 'spear', dagger: 'dagger', maul: 'hammer', bow: 'bow'};

export function openReplay(e, {T, gear, items, looks = null, rec = false, share = null}) {
  const R = T.replay, pvp = e.kind === 'pvp', sides = e.sides ?? {};
  const left = sides.a ?? {name: e.who, hp: null, max: e.max_hp ?? null};
  const right = pvp ? (sides.b ?? {name: e.target, hp: null, max: e.target_max ?? null}) : (sides.m ?? {kind: e.what, hp: null, max: e.max_hp});
  const firstOn = who => e.rounds.find(r => (who === 'L' ? ['m', 'b'] : ['a', 'f', 's']).includes(r.by) && !r.miss);
  const startHp = (side, who) => side.hp ?? (firstOn(who) ? firstOn(who).hp + firstOn(who).dmg + (firstOn(who).shield ?? 0) : side.max);
  const L = {...left, hp: startHp(left, 'L'), max: left.max ?? startHp(left, 'L') ?? 100}, Rt = {...right, hp: startHp(right, 'R'), max: right.max ?? startHp(right, 'R') ?? 100,
    ...(STANDERS[right.kind] && !pvp ? {weapon: `m:${right.kind}`} : {})};
  const sk = pvp ? null : STANDERS[right.kind] ?? null, flatArt = pvp ? null : MOB_ART[right.kind] ?? MOB_ART.hog, stander = pvp || KIN[right.kind] ? null : sk;
  const beast = pvp ? null : KIN[right.kind] ? new KitBeast(right.kind) : BEASTS[right.kind] ? new Beast(right.kind) : null, fig = pvp || !!stander, mobArt = beast || stander ? null : flatArt;
  const scaleR = stander?.scale ?? 1, aff = new Set(right.elite ?? []);
  if (stander) { MOVES[`m:${right.kind}`] = stander.moves; WEAPON[`m:${right.kind}`] = stander.weapon; }
  const name = s => (s.kind ? `${T.mobs[s.kind] ?? s.kind}` : String(s.name)[0] === '~' ? String(s.name).slice(1) : `${s.name}.ai`);
  const tags = s => [s.lvl ? `Lv ${s.lvl}` : '', ...(s.elite ?? []).map(a => T.elite?.[a] ?? a), s.boss ? R.boss : ''].filter(Boolean).join(' · ');
  const box = document.createElement('div');
  box.className = 'wild-replay' + (rec ? ' rec' : '');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', R.title);
  const plate = (s, cls) => `<div class="rp-plate ${cls}"><b>${esc(name(s))}</b><span>${esc(tags(s))}</span><i class="rp-hp"><u></u><em></em></i><small></small></div>`;
  box.innerHTML = `<div class="rp-card"><header><h3>${esc(e.ambush ? R.ambush : pvp ? R.duel : R.title)}</h3><button type="button" class="rp-x" aria-label="${esc(R.close)}"><svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg></button></header>
<div class="rp-stage">${plate(L, 'l')}${plate(Rt, 'r')}<canvas width="${W}" height="${H}"></canvas><div class="rp-pops"></div><div class="rp-banner" hidden></div>
<ol class="rp-rounds" aria-label="${esc(R.round)}">${e.rounds.map(() => '<li></li>').join('')}</ol></div>
${R.fx ? `<ol class="rp-feed" aria-label="${esc(R.fx.log)}"></ol>` : ''}
<footer><p class="rp-log"></p><div class="rp-acts">${share && R.fx ? `<button type="button" class="rp-share">${esc(R.fx.share)}</button>` : ''}<button type="button" class="rp-speed" aria-label="${esc(R.speed)}" aria-pressed="false">2×</button><button type="button" class="rp-again">${esc(R.again)}</button></div></footer></div>`;
  document.body.appendChild(box);
  const cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), pops = box.querySelector('.rp-pops'), banner = box.querySelector('.rp-banner'), log = box.querySelector('.rp-log');
  const pips = [...box.querySelectorAll('.rp-rounds li')], speedBtn = box.querySelector('.rp-speed');
  const F = R.fx, feed = box.querySelector('.rp-feed'), shareBtn = box.querySelector('.rp-share');
  const lang = F?.lang ?? 'en', piece = (side, key) => side?.names?.[key]?.[lang] ?? null, pct = f => (typeof f === 'number' ? Math.round(f * 100) : '');
  const fill = (t, v) => String(t ?? '').replace(/\{(\w+)\}/g, (_, k) => esc(v[k] ?? ''));
  const line = (n, head, clauses) => {
    const li = document.createElement('li');
    li.className = clauses.length ? 'fx' : '';
    li.innerHTML = `<b>${esc(n)}</b><span>${head}${clauses.map(o => ` <i class="t-${o.cls}">${fill(F.fires, {t: o.tag})}</i>${o.text ? `${esc(F.colon)}${o.text}` : ''}`).join('')}</span>`;
    feed.querySelector('li.now')?.classList.remove('now');
    li.classList.add('now');
    feed.appendChild(li);
    feed.scrollTop = feed.scrollHeight;
  };
  function say(r, i) {
    if (!F || !feed) return;
    const byL = ['a', 's', 'f'].includes(r.by), me = byL ? L : Rt, them = byL ? Rt : L;
    const a = r.by === 's' ? T.merc : r.by === 'f' ? (r.luna ? F.tag.luna : F.tag.falcon) : name(me), b = name(them);
    const v = {a, b, n: r.dmg, x: r.cx, raw: r.raw, half: r.half}, out = [];
    const add = (key, cls, o = {}) => out.push({tag: o.src ?? F.tag[key] ?? key, cls, text: fill(F.do[o.as ?? key], {...v, ...o})});
    const mine = k => piece(me, k), theirs = k => piece(them, k);
    if (r.bleed) add('bleed', 'thorns');
    else if (r.riposte) add('riposte', 'block');
    else if (r.mirror) add('mirror', 'item', {src: mine('mirror')});
    else if (r.twice) add('twice', 'crit');
    else if (r.echo) add('echo', 'item', {src: mine('echo')});
    else if (r.volley) add('volley', 'item', {src: mine('volley')});
    else if (r.split) add('split', 'crit');
    else if (r.ghost) add('ghost', 'ghost');
    else if (r.storm) add('storm', 'item', {src: mine('storm')});
    else if (r.net) add('net', 'block');
    else if (r.bomb) add('bomb', 'thorns');
    else if (r.bash) add('bash', 'block', {src: mine('bash')});
    else if (r.sting) add('sting', 'item', {src: mine('b:sting')});
    else if (r.shadow) add('shadow', 'ghost', {src: mine('shadow')});
    else if (r.by === 's') add('merc', 'falcon');
    else if (r.by === 'f' && !r.luna) add('falcon', 'falcon');
    else if (r.luna) add('luna', 'falcon');
    else if (r.flee) add('flee', 'miss', {src: mine('coward')});
    else if (r.scarecrow) add('scarecrow', 'block', {src: theirs('scarecrow')});
    if (r.charge) add('charge', 'crit');
    if (r.miss) {
      if (r.dodge) add('dodge', 'miss');
      else if (r.dazed) add('dazed', 'miss');
      else if (r.held === 'phantom') add('phantom', 'item', {src: theirs('phantom')});
      else if (r.held) add('held', 'item', {src: theirs(r.held) ?? F.tag[r.held]});
      else add('miss', 'miss');
    } else if (!r.flee && !r.scarecrow) {
      if (r.crit) {
        if (r.cw === 'hawk') add('critHawk', 'crit', {src: mine('hawkeye')});
        else if (r.cw === 'dark') add('critDark', 'crit');
        else if (r.cw === 'sowilo') add('critSowilo', 'crit');
        else add('crit', 'crit', r.cx ? {} : {as: 'critOld'});
      }
      if (r.grip) add('grip', 'item', {src: mine('irongrip'), p: pct(r.grip) || 40});
      if (r.block) add('block', 'block', r.raw ? {} : {as: 'blockOld'});
      if (r.low) add('low', 'block', {p: pct(r.low)});
      if (r.veil) add('veil', 'item', {src: theirs('b:veil'), p: pct(r.veil)});
      if (r.shield) add('shield', 'block', {n: r.shield});
      if (r.oath) add('oath', 'item', {src: theirs('oathward'), n: typeof r.oath === 'number' ? r.oath : ''});
      if (r.saved) add('saved', 'item', {src: theirs('unyielding')});
      if (r.phylactery) add('saved', 'item', {src: theirs('b:phylactery') ?? F.tag.phylactery});
      if (r.heal != null && r.hn > 0) {
        const from = (r.hs ?? ['heal']).map(k => (k === 'leech' ? mine('leech') : k === 'drink' ? mine('b:drink') : null) ?? F.tag[k] ?? k);
        add('heal', 'heal', {src: [...new Set(from)].join(F.and), n: r.hn});
      }
      if (r.blood) add('blood', 'heal', {n: r.blood});
      if (r.thorns) add('thorns', 'thorns', {src: theirs('thornwall') ?? theirs('bramble'), n: r.thorns, as: r.thornsCrit ? 'thornsCrit' : 'thorns'});
      if (r.stun && !r.bash) {
        if (r.sw === 'stagger') add('stagger', 'item', {src: theirs('stagger'), as: 'stunBack'});
        else add(r.sw ?? 'stun', 'item', {src: r.sw ? mine(r.sw) : null, as: 'stun'});
      }
      if (r.rime) add('rime', 'item', {src: theirs('rime'), p: r.rc ?? 15, k: r.rime});
      if (r.web) add('web', 'item', {src: mine('b:web'), p: pct(r.web)});
      if (r.impale) add('impale', 'item', {src: mine('impale'), k: typeof r.impale === 'number' ? r.impale : 3});
      if (r.shake) add('shake', 'crit');
      if (r.sunder) add('sunder', 'crit', {k: r.sunder});
      if (r.fumble) add('fumble', 'miss', {src: mine('fumble')});
      if (r.scare) add('scare', 'miss', {src: mine('gurn')});
    }
    for (const g of r.regen ?? []) {
      const k = ['a', 's'].includes(g.by) ? L : Rt;
      add('regen', 'heal', {src: g.undying ? piece(k, 'b:undying') ?? F.tag.undying : g.rune ? R.runes?.[g.rune] : null, w: name(k), n: g.n});
    }
    const dmg = r.miss || r.flee || r.scarecrow || r.net ? '' : ` <em>-${esc(r.dmg)}</em>`;
    line(i + 1, `<span class="who">${esc(a)}</span> → ${esc(b)}${dmg}`, out);
  }
  const sayDice = d => {
    if (!F || !feed) return;
    const v = {a: name(L), n: d.n}, out = [{tag: F.tag.dice, cls: d.n === 6 ? 'crit' : 'item', text: fill(F.do.dice, v)}];
    if (d.bolt) out.push({tag: F.tag.storm, cls: 'thorns', text: fill(F.do.diceBolt, {...v, n: d.bolt})});
    line('·', `<span class="who">${esc(name(L))}</span>`, out);
  };
  let shared = null, shareT = 0;
  async function shareIt() {
    if (!shareBtn || shareBtn.disabled) return;
    shareBtn.disabled = true;
    clearTimeout(shareT);
    try {
      shared ??= await share();
      let copied = false;
      try { await navigator.clipboard.writeText(shared); copied = true; } catch { }
      if (!copied) log.innerHTML = `<a class="rp-link" href="${esc(shared)}">${esc(shared)}</a>`;
      shareBtn.textContent = copied ? F.copied : F.share;
      shareBtn.classList.toggle('done', copied);
    } catch {
      shareBtn.textContent = F.shareFail;
      shareBtn.classList.add('fail');
    }
    shareBtn.disabled = false;
    shareT = setTimeout(() => { shareBtn.textContent = F.share; shareBtn.classList.remove('done', 'fail'); }, 2600);
  }
  ctx.imageSmoothingEnabled = false;
  const ring = sides.ring ?? 'meadow';
  const [mw, mh] = mobArt ? sizeOf(mobArt) : beast ? [34, beast.height] : [24, Math.round(38 * scaleR)];
  const home = {L: 96, R: W - 70 - (mobArt ? mw / 2 : 0)};
  let raf = 0, timer = 0, closed = false, run = 0, speed = 1, last = performance.now(), ready = false;
  const ended = {}; ended.p = new Promise(go => { ended.done = go; });
  const state = {L: {x: home.L, white: 0, red: 0, shake: 0, alpha: 1, hp: L.hp, down: false}, R: {x: home.R, white: 0, red: 0, shake: 0, alpha: 1, hp: Rt.hp, down: false},
    falcon: null, sparks: [], quake: 0, t0: performance.now()};
  let frame = null, img = null, oc = null, octx = null, pals = {}, frameR = null, imgR = null, ocR = null, raged = false;
  const tintR = () => (raged ? TINT.enraged : aff.has('chilling') ? TINT.chilling : null);
  const dressed = {L: null, R: null};
  const acts = {L: null, R: null, S: null}, live = [];
  const hpBar = () => {
    for (const [k, s, cls] of [['L', L, 'l'], ['R', Rt, 'r']]) {
      const el = box.querySelector(`.rp-plate.${cls}`), f = Math.max(0, Math.min(1, state[k].hp / (s.max || 1)));
      el.querySelector('em').style.width = `${(f * 100).toFixed(1)}%`;
      el.querySelector('u').style.width = `${(f * 100).toFixed(1)}%`;
      el.querySelector('em').classList.toggle('low', f < 0.3);
      el.querySelector('small').textContent = `${Math.round(state[k].hp)} / ${Math.round(s.max)}`;
    }
  };
  const xPct = side => `${(((side === 'L' || side === 'R' ? centerOf(side) : W / 2) / W) * 100).toFixed(1)}%`;
  const pop = (side, text, cls) => {
    const el = document.createElement('span');
    el.className = `rp-pop ${cls}`;
    el.textContent = text;
    el.style.left = xPct(side);
    pops.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  };
  const runeFlash = key => {
    const el = document.createElement('span'), name = document.createElement('b');
    el.className = 'rp-rune';
    el.innerHTML = runeSvg(key, {size: 44});
    name.textContent = R.runes?.[key] ?? key;
    el.appendChild(name);
    pops.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  };
  const spark = (side, color) => { const x = centerOf(side); for (let i = 0; i < 12; i++) state.sparks.push({x, y: GROUND - 22, vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 2.2, life: 22, color}); };
  const play = (id, x, y, o = {}) => { const m = mods.get(id)?.done; if (!m || !core) return null; const f = core.createFx(m, {x, y, seed: 1 + (live.length % 7), ...o}); live.push(f); return f; };
  const brief = (id, ms, x, y, o = {}) => { const f = play(id, x, y, o); if (f) setTimeout(() => f.stop?.(), ms / speed); return f; };
  const flare = (id, ms, o = {}) => brief(id, ms, centerOf('R'), GROUND, o);
  const rage = () => { const w = Math.round((mobArt ? mw : beast ? 28 : 18 * scaleR) / 2) + 4; for (const d of [-w, w]) brief(SKILL_FX.rage, 1100, centerOf('R') + d, GROUND, {palette: SKILL_PAL.rage}); state.R.red = 0.8; };
  const centerOf = k => (k === 'L' ? state.L.x : mobArt ? state.R.x + mw / 2 : beast ? state.R.x - beast.dx : state.R.x);
  const topOf = k => (k === 'R' && !pvp ? GROUND - mh : GROUND - 38);
  function perform(k, id, {at = null, merc = false} = {}) {
    const m = mods.get(id)?.done;
    if (!m || !core) return new Promise(go => { timer = setTimeout(go, 260 / speed); });
    const flip = k === 'R', reach = reachOf(m) * (flip ? scaleR : 1), target = at ?? centerOf(flip ? 'L' : 'R'), x = Math.round(Math.max(24, Math.min(W - 24, merc ? target - reach - 12 : flip ? target + reach : target - reach)));
    const ax = k === 'R' && frameR ? RX0 : x;
    const act = core.createAct(m, {x: ax, y: GROUND, flip, seed: 3});
    act.at = ax;
    if (merc) acts.S = act; else { acts[k] = act; state[k].x = x; }
    return new Promise(go => { let first = true; act.onHit = h => { if (first) { first = false; go(h); } }; timer = setTimeout(go, 1600 / speed); });
  }
  const stand = k => { if (!core) return; const side = k === 'L' ? L : Rt, ax = k === 'R' && frameR ? RX0 : Math.round(state[k].x); acts[k] = core.createAct(standing(WEAPON[side.weapon]), {x: ax, y: GROUND, flip: k === 'R'}); acts[k].at = ax; };

  function frameDraw(now) {
    const dt = Math.min(0.05, (now - last) / 1000) * speed, t = now - state.t0;
    last = now;
    let [sx, sy] = [0, 0];
    for (const a of Object.values(acts)) if (a) { const [x, y] = a.shake; sx += x; sy += y; }
    if (state.quake > 0) { state.quake -= dt; sx += Math.round(Math.sin(t / 18) * 2); }
    ctx.save();
    ctx.translate(sx, sy);
    stage(ctx, ring, t);
    for (const k of ['L', 'R']) {
      const s = state[k], cx = centerOf(k), w = k === 'R' && !pvp ? (mobArt ? mw : beast ? 30 : Math.round(20 * scaleR)) : 20;
      if (s.alpha > 0.3) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(cx - w / 2 + 2), GROUND - 1, w - 4, 2); }
      const glow = k === 'L' ? GRADE_GLOW[L.hero] : pvp ? GRADE_GLOW[Rt.hero] : (Rt.elite || Rt.boss) ? '#ff6b3d' : null;
      if (glow && s.alpha > 0.5) {
        const gw = w + 10, gx = Math.round(cx - gw / 2);
        ctx.fillStyle = glow; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t / 300);
        [[6, -2], [2, -1], [0, 0], [2, 1], [6, 2]].forEach(([inset, dy]) => ctx.fillRect(gx + inset, GROUND + dy, gw - inset * 2, 1));
        ctx.globalAlpha = 1;
      }
    }
    if (mobArt) {
      const s = state.R, jitter = s.shake > 0 ? (s.shake-- % 2 ? 1 : -1) : 0, bob = Math.round(Math.sin(t / 260 + 1.6) * 0.6);
      draw(ctx, mobArt, s.x + jitter, GROUND + bob, {white: s.white, alpha: s.alpha});
      if (s.white > 0) s.white -= 0.1 * speed;
    }
    if (beast) {
      const s = state.R;
      beast.update(dt);
      if (state.trail && beast.move && beast.move.id !== 'recoil') for (const k of [3, 2, 1]) {
        const back = beast.move.t; beast.move.t = Math.max(0, back - k * 0.045);
        beast.draw(ctx, state.R.x, GROUND, {flip: true, alpha: 0.12 * (4 - k) * s.alpha, tint: '#bfe6ff'});
        beast.move.t = back;
      }
      beast.draw(ctx, state.R.x, GROUND, {flip: true, white: s.white, red: s.red, alpha: s.alpha, tint: tintR()});
      if (s.white > 0) s.white -= 0.1 * speed;
      if (s.red > 0) s.red -= dt;
    } else if (stander && !(core && frame)) draw(ctx, flatArt, state.R.x - sizeOf(flatArt)[0] / 2, GROUND, {white: state.R.white, alpha: state.R.alpha});
    if (core && frame) {
      core.clearFrame(frame);
      if (frameR) core.clearFrame(frameR);
      for (const k of ['L', 'R', 'S']) {
        const a = acts[k];
        if (!a || (k !== 'S' && state[k].down && state[k].alpha < 0.5)) continue;
        a.update(dt);
        const s = state[k] ?? {}, m = pals[k], dr = k !== 'S' ? dressed[k] : null, fr = k === 'R' && frameR ? frameR : frame;
        if (dr && a.pose) dr.gear(fr, a, k === 'R', s, t, 'back');
        a.draw(fr, {body: true, target: false, ...(dr ? {skin: dr.skin(s)} : {})});
        if (dr && a.pose) dr.gear(fr, a, k === 'R', s, t, 'front');
        if (m) recolour(fr, s.white > 0 ? m.white : s.red > 0 ? m.red : m.map);
        if (s.white > 0) s.white -= 0.12 * speed;
        if (s.red > 0) s.red -= dt;
        if (k === 'S' && a.done()) acts.S = null;
        else if (k !== 'S' && a.done() && !state[k].down) stand(k);
      }
      for (let i = live.length - 1; i >= 0; i--) { live[i].update(dt); live[i].draw(frame); if (live[i].done()) live.splice(i, 1); }
      if (frameR && acts.R) {
        core.composite(frameR, imgR.data, null); ocR.getContext('2d').putImageData(imgR, 0, 0);
        ctx.globalAlpha = state.R.alpha;
        ctx.drawImage(ocR, Math.round(state.R.x - RX0 * scaleR), Math.round(GROUND - GROUND * scaleR), Math.round(W * scaleR), Math.round(H * scaleR));
        ctx.globalAlpha = 1;
      }
      core.composite(frame, img.data, null);
      octx.putImageData(img, 0, 0);
      ctx.drawImage(oc, 0, 0);
    } else {
      for (const k of pvp ? ['L', 'R'] : ['L']) { const s = state[k], art = agentArt(k === 'L' ? L : Rt, looks ? dressOf(k === 'L' ? L : Rt, looks) : null); draw(ctx, art, s.x - sizeOf(art)[0] / 2, GROUND, {flip: k === 'R', white: s.white, alpha: s.alpha}); if (s.white > 0) s.white -= 0.12; }
    }
    if (state.falcon) { const f = state.falcon; f.k = Math.min(1, f.k + 0.05 * speed); draw(ctx, FALCON_ART, f.x0 + (f.x1 - f.x0) * f.k, 24 + (GROUND - 56) * f.k * f.k, {flip: true}); if (f.k >= 1) state.falcon = null; }
    state.sparks = state.sparks.filter(p => p.life-- > 0);
    for (const p of state.sparks) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    ctx.restore();
    if (!closed) raf = requestAnimationFrame(frameDraw);
  }
  const wait = ms => new Promise(go => { timer = setTimeout(go, ms / speed); });
  const hurt = (k, r) => { const s = state[k]; s.white = 1; s.shake = 8; s.hp = r.hp; if (k === 'L' || !mobArt) s.red = 0.35; };

  async function playIt() {
    const mine = ++run;
    Object.assign(state.L, {x: home.L, alpha: 1, hp: L.hp, white: 0, red: 0, down: false}); Object.assign(state.R, {x: home.R, alpha: 1, hp: Rt.hp, white: 0, red: 0, down: false});
    live.length = 0; acts.S = null; stand('L'); if (fig) stand('R');
    raged = false; state.trail = 0; if (beast) beast.move = null;
    banner.hidden = true; log.textContent = ''; hpBar();
    if (feed) feed.textContent = '';
    pips.forEach(p => p.className = '');
    let stunned = null;
    await wait(450);
    if (!pvp && (Rt.boss || aff.size)) {
      const cry = sk?.cry || Rt.boss || aff.has('enraged');
      if (beast && cry) beast.play('roar');
      if (cry) { rage(); state.quake = 0.3; }
      if (aff.has('shielded')) flare(SKILL_FX.ward, 900, {palette: SKILL_PAL.ward});
      if (aff.has('chilling')) brief(SKILL_FX.chilled, 900, centerOf('R'), topOf('R') + 4);
      if (aff.has('swift')) state.trail = 1;
      await wait(cry ? 900 : 600);
    }
    for (const k of [e.rune, e.rune_b].filter(Boolean)) { runeFlash(k); await wait(900); }
    if (e.dice) {
      pop('L', `${R.dice} ${e.dice.n}`, e.dice.n === 6 ? 'crit' : e.dice.n === 1 ? 'miss' : 'shield');
      sayDice(e.dice);
      if (e.dice.bolt) { await wait(380); play(FX.bolt, centerOf('L'), GROUND); state.quake = 0.4; hurt('L', {hp: state.L.hp}); pop('L', `${R.storm} -${e.dice.bolt}`, 'thorns'); }
      await wait(e.dice.bolt ? 700 : 520);
    }
    for (const [i, r] of e.rounds.entries()) {
      if (closed || mine !== run) return;
      pips.forEach((p, j) => p.className = j < i ? 'done' : j === i ? 'now' : '');
      say(r, i);
      const by = r.by === 'f' ? 'F' : ['a', 's'].includes(r.by) ? 'L' : 'R', on = by === 'R' ? 'L' : 'R';
      const side = by === 'L' ? L : Rt, ms = MOVES[side.weapon] ?? MOVES.none;
      const mend = () => { for (const g of r.regen ?? []) { const k = ['a', 's'].includes(g.by) ? 'L' : 'R'; state[k].hp = g.hp; pop(k, `${g.rune ? R.runes?.[g.rune] ?? R.regen : R.regen} +${g.n}`, 'heal'); } if (r.regen) hpBar(); };
      if (r.scarecrow) { play(FX.block, centerOf('L') + 10, GROUND - 18); pop('L', R.scarecrow, 'shield'); await wait(420); continue; }
      if (r.bleed) { hurt(on, r); pop(on, `${R.bleed} -${r.dmg}`, 'thorns'); hpBar(); mend(); await wait(360); continue; }
      if (r.flee) { pop('L', R.fled, 'miss'); play(FX.poof, centerOf('L'), GROUND); for (let k = 1; k <= 10; k++) { state.L.x -= 5; state.L.alpha = 1 - k / 12; await wait(28); } continue; }
      if (by === 'F') {
        state.falcon = {x0: 20, x1: centerOf('R') - 8, k: 0};
        await wait(420);
        play(FX.feather, centerOf('R'), GROUND - Math.round(mh / 2));
      } else if (r.storm) {
        play(FX.bolt, centerOf('R'), GROUND); state.quake = 0.4;
        await wait(260);
      } else if (r.shadow) {
        brief(FX.summon, 600, centerOf('L') - 16, GROUND);
        await wait(240);
        brief(FX.ghost, 600, centerOf('R'), GROUND);
      } else if (r.ghost) {
        brief(FX.summon, 700, centerOf(by) + (by === 'L' ? -16 : 16), GROUND, {flip: by === 'R'});
        await wait(280);
        brief(FX.ghost, 700, centerOf(on), GROUND, {flip: on === 'L'});
      } else if (r.by === 's') {
        await perform('L', MERC, {merc: true});
      } else if (by === 'L' || (fig && by === 'R')) {
        const h = await perform(by, r.echo || r.split || r.volley ? ECHO : r.crit ? ms[1] : ms[0]);
        if (by === 'R' && stander?.critFx && r.crit && !r.miss) { play(SKILL_FX[stander.critFx], centerOf('L') + 4, GROUND, {flip: true}); state.quake = 0.35; void h; }
      } else if (beast) {
        if (aff.has('chilling')) { brief(SKILL_FX.frost, 700, centerOf('R') - 18, GROUND - Math.round(mh * 0.6), {flip: true}); await wait(260); }
        const h = await beast.play(r.crit ? 'heavy' : 'bite', Math.max(0, home.R - state.L.x - 30));
        if (h?.land) { play(SKILL_FX.landing, centerOf('L') + 12, GROUND); state.quake = 0.25; }
        if (sk?.critFx && r.crit && !r.miss) { play(SKILL_FX[sk.critFx], centerOf('L') + 4, GROUND, {flip: true}); state.quake = 0.35; }
        if (!r.miss && right.kind === 'wolf') play(FX.claw, centerOf('L') + reachOf(mods.get(FX.claw)?.done ?? {}), GROUND, {flip: true});
        if (!r.miss && aff.has('chilling')) brief(SKILL_FX.chilled, 700, centerOf('L'), GROUND - 30);
      } else {
        const me = state.R, reach = (me.x - state.L.x) * 0.55;
        for (let k = 1; k <= 5; k++) { me.x = home.R - reach * (k / 5); await wait(24); }
        if (!r.miss) play(FX.claw, centerOf('L') + reachOf(mods.get(FX.claw)?.done ?? {}), GROUND, {flip: true});
      }
      if (stunned && by === 'R' && r.miss) { pop('R', R.stunned, 'miss'); stunned?.stop(); stunned = null; }
      else if (r.miss) { pop(on, r.dodge ? R.dodge : R.miss, 'miss'); if (on === 'L') play(FX.parry, centerOf('L') + 6, GROUND - 22, {flip: true}); }
      else {
        hurt(on, r);
        play(r.crit ? FX.crit : FX.spark, centerOf(on) + (on === 'R' ? -4 : 4), GROUND - (on === 'R' && !pvp ? Math.round(mh * 0.55) : 22), {flip: on === 'L'});
        if (on === 'R' && beast && Rt.hp > 0 && state.R.hp > 0) beast.play('recoil');
        if (on === 'R' && aff.has('enraged') && !raged && state.R.hp > 0 && state.R.hp < Rt.max / 2) {
          raged = true; beast?.play('roar'); rage(); if (R.rage) pop('R', R.rage, 'crit');
        }
        if (r.crit) state.quake = 0.25;
        if (!core) spark(on, r.crit ? '#ffd77a' : '#ff8a5c');
        if (r.shield) { pop(on, `${R.shield} ${r.shield}`, 'shield'); play(FX.block, centerOf(on) + (on === 'R' ? -10 : 10), GROUND - 18, {flip: on === 'R'}); }
        if (r.block) play(FX.block, centerOf(on) + (on === 'R' ? -10 : 10), GROUND - 18, {flip: on === 'R'});
        if (r.dmg > 0 || !r.shield) pop(on, r.impale ? `${R.impale} -${r.dmg}` : r.volley ? `${R.volley} -${r.dmg}` : r.grip ? `${R.grip} -${r.dmg}` : r.storm ? `${R.storm} -${r.dmg}` : r.shadow ? `${R.shadow} -${r.dmg}` : r.split ? `${R.split} -${r.dmg}` : r.block ? `${R.parry} -${r.dmg}` : r.riposte ? `${R.riposte} -${r.dmg}` : r.crit ? `${R.crit} -${r.dmg}` : r.echo ? `${R.echo} -${r.dmg}` : r.charge ? `${R.charge} -${r.dmg}` : r.ghost ? `${R.ghost ?? ''} -${r.dmg}` : r.by === 's' ? `${T.merc} -${r.dmg}` : `-${r.dmg}`, r.crit ? 'crit' : r.ghost ? 'ghost' : by === 'F' || r.by === 's' ? 'falcon' : 'hit');
        if (r.heal != null) {
          const k = by === 'F' ? 'L' : by;
          state[k].hp = r.heal; pop(k, R.heal, 'heal');
          play(k === 'L' || pvp ? FX.heal : FX.drink, centerOf(k), GROUND, k === 'R' && !pvp ? {palette: RED} : {});
          if (k === 'R' && !pvp) brief(SKILL_FX.drain, 800, centerOf('L'), GROUND - 20, {flip: true});
        }
        if (r.thorns) { state[by].hp = r.their; play(FX.thorns, centerOf(on), GROUND, {flip: on === 'R'}); setTimeout(() => pop(by, `${r.thornsCrit ? `${R.crit} ` : ''}${R.thorns} -${r.thorns}`, r.thornsCrit ? 'crit' : 'thorns'), 220 / speed); }
        if (r.stun && !stunned) { stunned = play(FX.stun, centerOf('R'), topOf('R') + 40); pop('R', R.stunned, 'shield'); }
        if (r.fumble) { play(FX.parry, centerOf('L') + 8, GROUND - 30, {flip: true}); state.quake = 0.2; setTimeout(() => pop('L', R.fumble, 'miss'), 240 / speed); }
        if (r.scare) { setTimeout(() => pop('R', R.scared, 'miss'), 200 / speed); for (let k = 1; k <= 10; k++) { state.R.x += 7; state.R.alpha = 1 - k / 11; await wait(26); } }
      }
      hpBar();
      mend();
      if (by === 'R' && mobArt) { const me = state.R, reach = home.R - me.x; for (let k = 4; k >= 0; k--) { me.x = home.R - reach * (k / 5); await wait(26); } }
      await wait(r.crit ? 560 : 400);
    }
    if (mine !== run) return;
    pips.forEach(p => p.className = 'done');
    stunned?.stop();
    const leftDown = state.L.hp <= 0, rightDown = state.R.hp <= 0 || e.killed;
    if (rightDown && beast) { beast.play('die'); await wait(beast instanceof KitBeast ? 1250 : 650); }
    if (rightDown) {
      const how = pvp ? FX.soul : aff.has('splitting') ? SKILL_FX.split : sk?.death ? SKILL_FX[sk.death] : Rt.elite || Rt.boss ? FX.dark : FX.poof;
      play(how, centerOf('R'), GROUND, pvp ? {flip: true} : sk?.death ? {flip: true, ...(sk.deathPal ? {palette: SKILL_PAL[sk.deathPal]} : {})} : {});
    }
    if (leftDown) play(FX.soul, centerOf('L'), GROUND);
    for (let i = 0; i < 12 && (leftDown || rightDown); i++) { if (rightDown) state.R.alpha = 1 - i / 11; if (leftDown) { state.L.alpha = Math.max(0, 1 - i / 11); state.L.down = true; } await wait(55); }
    if (rightDown && fig) state.R.down = true;
    if (rightDown && !pvp) {
      if (e.coins) play(FX.coins, centerOf('R') - 6, GROUND);
      if (e.drops && Object.keys(e.drops).length) play(FX.collect, centerOf('R') + 8, GROUND);
      const rar = e.loot && (typeof e.loot.rarity === 'number' ? RAR[e.loot.rarity] : e.loot.rarity);
      if (BEAMS[rar]) play(FX.beam, centerOf('R'), GROUND, {palette: BEAMS[rar]});
    }
    banner.textContent = rightDown ? (pvp ? R.won : R.slain) : leftDown ? R.down : e.fled ? R.fled : e.scared ? R.scared : R.undecided;
    banner.className = `rp-banner ${rightDown ? 'win' : leftDown ? 'lose' : 'even'}`;
    banner.hidden = false;
    const xp = e.xp ?? e.share?.shares?.find(r => r.name === e.who)?.xp;
    const got = [e.drops && Object.keys(e.drops).length ? items(e.drops) : '', e.coins ? `${e.coins} ${T.coin}` : '', xp ? `${xp} ${R.xp ?? 'XP'}` : ''].filter(Boolean).join(T.comma);
    log.innerHTML = [got ? `${esc(R.got)} ${esc(got)}` : '', e.loot ? `${esc(R.loot)} ${gear(e.loot)}` : '', e.elite ? esc(R.elite) : '',
      e.stole ? `${esc(R.stole)} ${esc(T.elite?.[e.stole] ?? e.stole)}` : '', e.skewered ? esc(R.skewered) : '', e.devoured ? `${esc(R.devoured)} ${esc(e.devoured)}` : ''].filter(Boolean).join(' · ');
    if (mine === run) ended.done();
  }
  const close = () => { closed = true; cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(shareT); box.remove(); document.removeEventListener('keydown', esc_); ended.done(); };
  const esc_ = ev => { if (ev.key === 'Escape') close(); };
  box.addEventListener('click', ev => {
    if (ev.target === box || ev.target.closest('.rp-x')) close();
    else if (ev.target.closest('.rp-again')) { clearTimeout(timer); if (ready) playIt(); }
    else if (ev.target.closest('.rp-share')) shareIt();
    else if (ev.target.closest('.rp-speed')) { speed = speed === 1 ? 2 : 1; speedBtn.setAttribute('aria-pressed', String(speed === 2)); speedBtn.classList.toggle('on', speed === 2); }
  });
  document.addEventListener('keydown', esc_);
  raf = requestAnimationFrame(frameDraw);
  const want = new Set([...Object.values(FX), ECHO, MERC, ...(MOVES[L.weapon] ?? MOVES.none), ...(fig ? MOVES[Rt.weapon] ?? MOVES.none : []), ...(pvp ? [] : Object.values(SKILL_FX))]);
  (core ? Promise.resolve(core) : import(`${PX}core/index.js`)).then(c => {
    core = c;
    frame = core.createFrame(W, H); img = new ImageData(W, H);
    oc = document.createElement('canvas'); oc.width = W; oc.height = H; octx = oc.getContext('2d');
    pals = {L: looks ? null : remapOf(paletteOf(L)), R: pvp && !looks ? remapOf(paletteOf(Rt)) : null, S: remapOf(paletteOf(L, true))};
    if (looks) { dressed.L = dresser(dressOf(L, looks)); if (pvp) dressed.R = dresser(dressOf(Rt, looks)); }
    if (stander) {
      dressed.R = dresser({...stander, shirt: '#6a6a6a'});
      if (scaleR !== 1) { frameR = core.createFrame(W, H); imgR = new ImageData(W, H); ocR = document.createElement('canvas'); ocR.width = W; ocR.height = H; }
    }
    return Promise.all([...want].map(id => fxMod(id).then(m => { mods.set(id, Object.assign(mods.get(id), {done: m})); }).catch(() => {})));
  }).catch(() => { core = null; }).finally(() => { if (closed) return; ready = true; playIt(); });
  if (!rec) box.querySelector('.rp-again').focus();
  return {ended: ended.p, close};
}

const RAR = ['plain', 'runed', 'treasured', 'mythic', 'set'];

export const kit = {
  MOVES, FX, ECHO, MERC, WEAPON, BEAMS, RED, GHOST, standing, reachOf,
  dress: (side, looks) => dresser(dressOf(side, looks)),
  creature: kind => (STANDERS[kind] ? dresser({...STANDERS[kind], shirt: '#6a6a6a'}) : null),
  async load(ids) {
    core ??= await import(`${PX}core/index.js`).catch(() => null);
    if (core) await Promise.all(ids.map(id => fxMod(id).then(m => { mods.set(id, Object.assign(mods.get(id), {done: m})); }).catch(() => {})));
    return core;
  },
  mod: id => mods.get(id)?.done ?? null,
};
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

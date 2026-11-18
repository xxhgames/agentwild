const DEG = Math.PI / 180;
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hexOf = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const shade = (h, f) => hexOf(rgb(h).map(v => v * f));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hexOf(x.map((v, i) => v * (1 - k) + y[i] * k)); };
const TONES = [1.2, 1, 0.78, 0.58];

class Raster {
  constructor(w, h, ox, oy) { Object.assign(this, {w, h, ox, oy}); this.col = new Array(w * h).fill(null); this.z = new Float32Array(w * h).fill(-1e9); this.part = new Int16Array(w * h).fill(-1); this.tone = new Int8Array(w * h); }
  clear() { this.col.fill(null); this.z.fill(-1e9); this.part.fill(-1); }
  put(x, y, z, part, col, tone) {
    const X = Math.round(x) + this.ox, Y = Math.round(y) + this.oy;
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    const i = Y * this.w + X;
    if (z < this.z[i]) return;
    this.z[i] = z; this.part[i] = part; this.col[i] = col; this.tone[i] = tone;
  }
}
const toneOf = t => (t < -0.5 ? 0 : t < 0.28 ? 1 : t < 0.7 ? 2 : 3);
let partN = 0;
function shapes(R) {
  return {
    ell(cx, cy, rx, ry, rot, col, z, {under = null, cut = 0.35, flat = false} = {}) {
      const id = partN++, c = Math.cos(rot), s = Math.sin(rot), m = Math.ceil(Math.max(rx, ry)) + 1;
      for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
        const u = (x * c + y * s) / rx, v = (-x * s + y * c) / ry;
        if (u * u + v * v > 1) continue;
        const t = flat ? 0 : v * 0.8 - u * 0.25 + (u * u + v * v > 0.8 ? 0.25 : 0);
        R.put(cx + x, cy + y, z, id, under && v > cut ? under : col, under && v > cut ? Math.min(1, toneOf(t)) : toneOf(t));
      }
    },
    cap(ax, ay, bx, by, ra, rb, col, z, {tone = 0} = {}) {
      const id = partN++, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, m = Math.ceil(Math.max(ra, rb)) + 1;
      for (let y = Math.floor(Math.min(ay, by)) - m; y <= Math.ceil(Math.max(ay, by)) + m; y++) for (let x = Math.floor(Math.min(ax, bx)) - m; x <= Math.ceil(Math.max(ax, bx)) + m; x++) {
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), px = ax + dx * k, py = ay + dy * k, r = ra + (rb - ra) * k;
        const ex = x - px, ey = y - py, d = Math.hypot(ex, ey);
        if (d > r + 0.35) continue;
        const n = d / (r || 1), t = (ey / (d || 1)) * n * 0.8 - (ex / (d || 1)) * n * 0.25;
        R.put(x, y, z, id, col, Math.min(3, toneOf(t) + tone));
      }
    },
    poly(pts, col, z, tone = 1) {
      const id = partN++, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) R.put(x, y, z, id, col, tone);
      }
    },
    dot(x, y, col, z, tone = 1) { R.put(x, y, z, partN++, col, tone); },
  };
}

function knee(hx, hy, fx, fy, l1, l2, dir) {
  let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy);
  if (d > l1 + l2 - 0.01) { const k = (l1 + l2 - 0.01) / d; dx *= k; dy *= k; d = l1 + l2 - 0.01; }
  const a = Math.atan2(dy, dx), b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [hx + Math.cos(a - dir * b) * l1, hy + Math.sin(a - dir * b) * l1, hx + dx, hy + dy];
}
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const REST = {x: 0, y: 0, lean: 0, crouch: 0, head: 0, jaw: 0, tail: 0, stretch: 1, tilt: 0, fn: [0, 0], ff: [0, 0], bn: [0, 0], bf: [0, 0]};

function quadruped(R, B, P) {
  const S = shapes(R), C = B.col;
  const lean = P.lean * DEG, by = B.body.y + P.crouch + P.y, bx = P.x;
  const onBody = (x, y) => { const [u, v] = rot(x * P.stretch, y, lean); return [bx + u, by + v]; };
  const leg = (which, far) => {
    const front = which === 'f', L = B.leg, [hx, hy] = onBody(front ? L.front : L.back, L.hip);
    const off = P[(front ? 'f' : 'b') + (far ? 'f' : 'n')], fx = P.x + (front ? L.front : L.back) + (far ? L.spread : 0) + off[0], fy = -off[1] + P.y * 0.3;
    const [kx, ky, ex, ey] = knee(hx + (far ? L.spread : 0), hy, fx, Math.min(fy, 0), L.upper, L.lower, front ? 1 : -1);
    const z = far ? 1 : 6, col = far ? shade(C.leg ?? C.body, 0.78) : C.leg ?? C.body;
    S.cap(hx + (far ? L.spread : 0), hy, kx, ky, L.thick, L.thick * 0.8, col, z);
    S.cap(kx, ky, ex, ey, L.thick * 0.8, L.thick * 0.62, col, z + 0.1);
    S.cap(ex, ey - 0.5, ex + (front ? 1 : 0.5), ey, L.thick * 0.7, L.thick * 0.6, far ? shade(C.foot, 0.8) : C.foot, z + 0.2);
  };
  leg('f', true); leg('b', true);
  const [tx, ty] = onBody(B.tail.x, B.tail.y), ta = (B.tail.a - P.tail) * DEG + lean;
  B.tail.draw(S, tx, ty, ta, C);
  S.ell(...onBody(0, 0), B.body.rx * P.stretch, B.body.ry, lean, C.body, 5, {under: C.under, cut: B.body.cut ?? 0.35});
  if (B.chest) S.ell(...onBody(B.chest.x, B.chest.y), B.chest.rx, B.chest.ry, lean, C.chest ?? C.body, 5.2, {under: C.under, cut: 0.4});
  if (B.rump) S.ell(...onBody(B.rump.x, B.rump.y), B.rump.rx, B.rump.ry, lean, C.body, 5.1, {under: C.under, cut: 0.45});
  leg('b', false); leg('f', false);
  const [nx, ny] = onBody(B.neck.x, B.neck.y), ha = lean + P.head * DEG;
  const at = (x, y) => { const [u, v] = rot(x, y, ha); return [nx + u, ny + v]; };
  if (B.neck.r) S.cap(...onBody(B.neck.x - 4, B.neck.y + 1), nx, ny, B.neck.r + 1, B.neck.r, C.neck ?? C.body, 6.5);
  const H = B.head;
  S.ell(...at(H.x, H.y), H.rx, H.ry, ha, C.head ?? C.body, 7, {under: C.under, cut: 0.5});
  if (H.jaw) { const ja = ha + P.jaw * 32 * DEG, [jx, jy] = at(H.jaw.x, H.jaw.y), [u, v] = rot(H.jaw.len, 0, ja); S.cap(jx, jy, jx + u, jy + v, H.jaw.r, H.jaw.r * 0.7, C.jaw ?? C.under ?? C.body, 6.8); if (P.jaw > 0.25) S.cap(jx + u * 0.3, jy + v * 0.3 - 1, jx + u * 0.9, jy + v * 0.9 - 1, 0.6, 0.6, C.mouth ?? '#5a1418', 6.85, {tone: 1}); }
  if (H.snout) S.ell(...at(H.snout.x, H.snout.y), H.snout.rx, H.snout.ry, ha, C.snout ?? C.head ?? C.body, 7.5, {under: C.under, cut: 0.4});
  for (const e of H.ears ?? []) S.poly(e.pts.map(([x, y]) => at(x, y)), e.far ? shade(C.ear ?? C.body, 0.75) : C.ear ?? C.body, e.far ? 6.6 : 7.8, e.far ? 2 : 1);
  B.extra?.(S, at, P, C, onBody);
  const [ex, ey] = at(H.eye[0], H.eye[1]);
  S.dot(ex, ey, C.eye, 9, 1);
  if (C.eyeGlow) S.dot(ex - 1, ey, shade(C.eye, 0.6), 8.9, 1);
}

export const BEASTS = {
  hog: {
    size: [64, 44], origin: [30, 40],
    col: {body: '#a8705e', under: '#c9907a', leg: '#8e5a4a', foot: '#2e1c18', head: '#a8705e', snout: '#e8a8a0', ear: '#8e5a4a', eye: '#1a0e0c', bristle: '#5e3a30', tusk: '#f4efe0'},
    body: {y: -13, rx: 15, ry: 9, cut: 0.4}, rump: {x: -8, y: -1, rx: 9, ry: 9},
    neck: {x: 11, y: -3}, head: {x: 5, y: 2, rx: 7, ry: 6, eye: [4, -2], snout: {x: 9, y: 2, rx: 3.2, ry: 3},
      ears: [{pts: [[-1, -4], [3, -10], [4, -4]]}, {pts: [[-3, -4], [0, -9], [1, -4]], far: true}], jaw: {x: 3, y: 4, len: 7, r: 2}},
    leg: {front: 9, back: -9, hip: 4, upper: 5, lower: 5, thick: 2.6, spread: 3},
    tail: {x: -15, y: -3, a: 200, draw(S, x, y, a, C) { const [u, v] = rot(3, 0, a); S.cap(x, y, x + u, y + v, 1, 0.8, C.body, 2); S.dot(x + u - 1, y + v - 2, C.body, 2); S.dot(x + u, y + v - 3, C.body, 2); }},
    extra(S, at, P, C, onBody) {
      for (let i = -10; i <= 8; i += 2) { const [x, y] = onBody(i, -9 + Math.abs(i) * 0.06); S.cap(x, y, x - 1, y - 2, 0.7, 0.5, C.bristle, 5.5); }
      const [a, b] = at(10, 4), [c, d] = at(13, 0), [e, f] = at(11, 4);
      S.poly([[a, b], [c, d], [e + 1, f + 1]], C.tusk, 8.5, 0);
      const [g, h] = at(12, 2);
      S.dot(g, h, '#5a1e1e', 8.6, 2);
    },
    moves: {bite: 'gore', heavy: 'charge'},
  },
  wolf: {
    size: [72, 46], origin: [34, 42],
    col: {body: '#8a8f9c', under: '#c8ccd4', chest: '#9aa0ac', leg: '#7a7f8c', foot: '#3a3d46', head: '#8a8f9c', snout: '#a8acb6', jaw: '#c8ccd4', ear: '#6a6e7a', eye: '#f2c94c', eyeGlow: true, mouth: '#6a1418', fang: '#f4efe0', ruff: '#a8acb6'},
    body: {y: -18, rx: 15, ry: 6.5, cut: 0.3}, chest: {x: 9, y: 1, rx: 8, ry: 7.5}, rump: {x: -9, y: 0, rx: 7, ry: 6.5},
    neck: {x: 13, y: -5, r: 4}, head: {x: 4, y: -1, rx: 5.5, ry: 4.5, eye: [3, -2], snout: {x: 9, y: 1, rx: 5, ry: 2.4},
      ears: [{pts: [[-1, -3], [1, -10], [4, -4]]}, {pts: [[-3, -3], [-2, -9], [1, -4]], far: true}], jaw: {x: 3, y: 3, len: 9, r: 1.6}},
    leg: {front: 10, back: -10, hip: 3, upper: 8, lower: 8, thick: 2.1, spread: 3},
    tail: {x: -15, y: -3, a: 205, draw(S, x, y, a, C) {
      for (let i = 0; i < 4; i++) { const [u, v] = rot(3 + i * 3, i * 0.8, a); const [p, q] = rot(i * 3, i * 0.5, a); S.cap(x + p, y + q, x + u, y + v, 2.6 - i * 0.3, 2.3 - i * 0.4, i === 3 ? C.under : C.body, 2); }
    }},
    extra(S, at, P, C, onBody) {
      const [rx, ry] = at(-3, 3);
      S.ell(rx, ry, 4, 5, 0.4, C.ruff, 6.7, {under: C.under, cut: 0.2});
      for (let i = -8; i <= 6; i += 3) { const [x, y] = onBody(i, -5); S.cap(x, y, x + 2, y - 0.5, 1, 0.8, shade(C.body, 0.72), 5.6); }
      if (P.jaw > 0.2) { const [a, b] = at(11, 2); S.dot(a, b + 1, C.fang, 8.2, 0); const [c, d] = at(8, 2); S.dot(c, d + 1, C.fang, 8.2, 0); }
      const [n, m] = at(14, 0.5); S.dot(n, m, '#1a1a20', 8.6, 2);
    },
    moves: {bite: 'bite', heavy: 'pounce'},
  },
  deer: {
    size: [70, 60], origin: [32, 56],
    col: {body: '#b8844a', under: '#ecdcb4', leg: '#a8743e', foot: '#2a1a10', head: '#b8844a', snout: '#a8743e', ear: '#a8743e', eye: '#1a1010', antler: '#e8dcc0', spots: '#f2e6c8', nose: '#1a1010'},
    body: {y: -19, rx: 13, ry: 6.5, cut: 0.35}, chest: {x: 8, y: 0, rx: 6.5, ry: 6.5}, rump: {x: -8, y: -1, rx: 6.5, ry: 6},
    neck: {x: 11, y: -10, r: 2.6}, head: {x: 3, y: -2, rx: 4.5, ry: 3.6, eye: [2, -1.5], snout: {x: 6, y: 1, rx: 3.2, ry: 2},
      ears: [{pts: [[-3, -2], [-8, -6], [-2, -4]]}, {pts: [[-2, -3], [-6, -8], [-1, -4]], far: true}], jaw: {x: 3, y: 2.5, len: 6, r: 1.1}},
    leg: {front: 9, back: -9, hip: 3, upper: 9, lower: 9, thick: 1.5, spread: 2.5},
    tail: {x: -13, y: -3, a: 215, draw(S, x, y, a, C) { const [u, v] = rot(3, 0, a); S.cap(x, y, x + u, y + v, 1.4, 1.2, C.under, 2); }},
    extra(S, at, P, C, onBody) {
      for (const [i, j] of [[-6, -3], [-2, -4], [2, -3], [-4, 0], [0, -1], [5, -1]]) { const [x, y] = onBody(i, j); S.dot(x, y, C.spots, 5.4, 0); }
      for (const sg of [0, 1]) {
        const z = sg ? 7.9 : 6.55, col = sg ? C.antler : shade(C.antler, 0.78), o = sg ? 1 : -1.5;
        const seg = (p, q) => { const [a1, b1] = at(p[0] + o, p[1]), [a2, b2] = at(q[0] + o, q[1]); S.cap(a1, b1, a2, b2, 0.65, 0.55, col, z); };
        seg([0, -3], [-2, -8]); seg([-2, -8], [-5, -12]); seg([-1, -6], [3, -9]); seg([-5, -12], [-9, -14]); seg([-5, -12], [-3, -16]); seg([-3, -9], [-7, -9]);
      }
      const [n, m] = at(9, 0.5); S.dot(n, m, C.nose, 8.6, 1);
    },
    moves: {bite: 'gore', heavy: 'charge'},
  },
  fox: {
    size: [64, 40], origin: [30, 36],
    col: {body: '#e8742e', under: '#f4efe0', leg: '#3a2418', foot: '#1a1010', head: '#e8742e', snout: '#f0904a', jaw: '#f4efe0', ear: '#e8742e', eye: '#2a1a10', tip: '#f4efe0', mouth: '#6a1418', fang: '#f4efe0'},
    body: {y: -12, rx: 11, ry: 4.6, cut: 0.25}, chest: {x: 7, y: 0.5, rx: 5, ry: 5}, rump: {x: -7, y: 0, rx: 5, ry: 4.6},
    neck: {x: 10, y: -3, r: 3}, head: {x: 3, y: -1, rx: 4.2, ry: 3.6, eye: [2, -1.5], snout: {x: 7, y: 1, rx: 4, ry: 1.8},
      ears: [{pts: [[-1, -2], [0, -9], [3, -3]]}, {pts: [[-3, -2], [-3, -8], [0, -3]], far: true}], jaw: {x: 2, y: 2, len: 7, r: 1.2}},
    leg: {front: 7, back: -7, hip: 2, upper: 5, lower: 5, thick: 1.4, spread: 2.5},
    tail: {x: -11, y: -2, a: 195, draw(S, x, y, a, C) {
      for (let i = 0; i < 5; i++) { const [p, q] = rot(i * 2.6, i * 0.9, a), [u, v] = rot(2.6 + i * 2.6, (i + 1) * 0.9, a); S.cap(x + p, y + q, x + u, y + v, 2 + Math.min(i, 2) * 0.6, 2.2 + Math.min(i, 2) * 0.5, i >= 4 ? C.tip : C.body, 2); }
    }},
    extra(S, at, P, C) {
      const [a, b] = at(0.5, -8); S.dot(a, b, '#2a1a10', 7.9, 1);
      if (P.jaw > 0.2) { const [c, d] = at(9, 2); S.dot(c, d + 1, C.fang, 8.2, 0); }
      const [n, m] = at(11, 0.5); S.dot(n, m, '#1a1010', 8.6, 1);
    },
    moves: {bite: 'bite', heavy: 'pounce'},
  },
  beaver: {
    size: [64, 40], origin: [32, 36],
    col: {body: '#8a5a34', under: '#a8744a', leg: '#6e4428', foot: '#2a1a10', head: '#8a5a34', snout: '#9a6a44', ear: '#6e4428', eye: '#1a1010', tooth: '#f2e6b0', paddle: '#3a2a1e'},
    body: {y: -10, rx: 11, ry: 7, cut: 0.4}, rump: {x: -6, y: 1, rx: 8, ry: 7},
    neck: {x: 9, y: -2}, head: {x: 4, y: 1, rx: 5.5, ry: 4.8, eye: [3, -2], snout: {x: 6, y: 1.5, rx: 3, ry: 2.6},
      ears: [{pts: [[-1, -4], [1, -6], [2, -4]]}], jaw: {x: 4, y: 3, len: 5, r: 1.4}},
    leg: {front: 7, back: -6, hip: 4, upper: 3, lower: 3, thick: 2, spread: 2.5},
    tail: {x: -15, y: 4, a: 185, draw(S, x, y, a, C) {
      const [u, v] = rot(10, 0, a); S.ell(x + u / 2, y + v / 2, 6.5, 2.4, a, C.paddle, 2, {flat: true});
      for (let i = 2; i <= 8; i += 3) { const [p, q] = rot(i, -1, a), [r, s] = rot(i + 1, 1, a); S.cap(x + p, y + q, x + r, y + s, 0.4, 0.4, shade(C.paddle, 0.6), 2.1); }
    }},
    extra(S, at, P, C) {
      const [a, b] = at(8, 4.5), [c, d] = at(8, 6.5); S.cap(a, b, c, d, 1.1, 1, C.tooth, 8.4, {tone: 0});
      const [n, m] = at(9, 0); S.dot(n, m, '#1a1010', 8.6, 1);
    },
    moves: {bite: 'bite', heavy: 'charge'},
  },
  tiger: {
    size: [80, 52], origin: [38, 48], claw: true,
    col: {body: '#e8842e', under: '#f6eedc', leg: '#e07a28', foot: '#f6eedc', head: '#e8842e', snout: '#f6eedc', jaw: '#f6eedc', ear: '#e07a28', eye: '#f2d24c', eyeGlow: true, stripe: '#1e1210', mouth: '#7a1a18', fang: '#f4efe0'},
    body: {y: -17, rx: 17, ry: 7, cut: 0.35}, chest: {x: 10, y: 1, rx: 8, ry: 7.5}, rump: {x: -10, y: 0, rx: 8, ry: 7},
    neck: {x: 15, y: -4, r: 4.5}, head: {x: 4, y: -1, rx: 6.5, ry: 5.5, eye: [3, -2], snout: {x: 8, y: 1.5, rx: 4, ry: 3},
      ears: [{pts: [[-1, -4], [1, -8], [4, -4]]}, {pts: [[-4, -3], [-4, -7], [-1, -4]], far: true}], jaw: {x: 4, y: 3.5, len: 7, r: 1.8}},
    leg: {front: 11, back: -11, hip: 3, upper: 7, lower: 7, thick: 2.6, spread: 3},
    tail: {x: -17, y: -3, a: 200, draw(S, x, y, a, C) {
      for (let i = 0; i < 6; i++) { const [p, q] = rot(i * 3, i * 1.2 - (i > 3 ? (i - 3) * 2 : 0), a), [u, v] = rot(3 + i * 3, (i + 1) * 1.2 - (i > 2 ? (i - 2) * 2 : 0), a); S.cap(x + p, y + q, x + u, y + v, 1.3, 1.2, i % 2 ? C.stripe : C.body, 2); }
    }},
    extra(S, at, P, C, onBody) {
      for (let i = -13; i <= 12; i += 4) { const [x, y] = onBody(i, -6), [u, v] = onBody(i - 1.5, 1); S.cap(x, y, u, v, 0.7, 0.4, C.stripe, 5.6); }
      for (const [i, j] of [[-1, -3], [1, -4]]) { const [x, y] = at(i, j), [u, v] = at(i + 2, j + 1); S.cap(x, y, u, v, 0.5, 0.4, C.stripe, 7.6); }
      if (P.jaw > 0.2) for (const k of [7, 10]) { const [c, d] = at(k, 3); S.dot(c, d + 1, C.fang, 8.2, 0); }
      const [n, m] = at(11.5, 0.5); S.dot(n, m, '#3a1a1a', 8.6, 1);
    },
    moves: {bite: 'bite', heavy: 'pounce'},
  },
  polar: {
    size: [80, 60], origin: [38, 52], claw: true,
    col: {body: '#eef2f6', under: '#cfd8e2', leg: '#dde4ec', foot: '#9aa6b4', head: '#eef2f6', snout: '#e2e8ee', ear: '#cfd8e2', eye: '#1a1a20', jaw: '#cfd8e2', mouth: '#5a1a22', fang: '#ffffff'},
    body: {y: -18, rx: 16, ry: 10, cut: 0.45}, rump: {x: -9, y: 1, rx: 10, ry: 9.5}, chest: {x: 9, y: 2, rx: 8, ry: 8},
    neck: {x: 14, y: -2, r: 5}, head: {x: 5, y: 1, rx: 6, ry: 5, eye: [3, -2], snout: {x: 7, y: 2, rx: 3.6, ry: 2.6},
      ears: [{pts: [[-2, -4], [-1, -7], [1, -4.5]]}], jaw: {x: 4, y: 4, len: 6, r: 1.8}},
    leg: {front: 11, back: -10, hip: 6, upper: 6, lower: 6, thick: 3.4, spread: 3},
    tail: {x: -17, y: -3, a: 200, draw(S, x, y, a, C) { S.dot(x - 1, y, C.body, 2); S.dot(x - 2, y, C.body, 2); }},
    extra(S, at, P, C) { const [n, m] = at(10.5, 1); S.dot(n, m, '#1a1a20', 8.6, 1); S.dot(n, m + 1, '#1a1a20', 8.6, 1); if (P.jaw > 0.2) { const [c, d] = at(8, 3.5); S.dot(c, d + 1, C.fang, 8.2, 0); } },
    moves: {bite: 'bite', heavy: 'rear'},
  },
  hare: {
    size: [48, 40], origin: [22, 36],
    col: {body: '#c8b08a', under: '#f4efe0', leg: '#b89c74', foot: '#f4efe0', head: '#c8b08a', snout: '#d8c09a', ear: '#c8b08a', eye: '#1a1010', inner: '#e8a8a0'},
    body: {y: -7, rx: 7.5, ry: 5, cut: 0.4}, rump: {x: -4, y: 1, rx: 5.5, ry: 5},
    neck: {x: 6, y: -3}, head: {x: 2, y: -1, rx: 3.6, ry: 3.2, eye: [1.5, -1], snout: {x: 3.5, y: 1, rx: 1.6, ry: 1.4},
      ears: [{pts: [[-1, -2], [-3, -13], [1, -12], [1, -3]]}, {pts: [[-2, -2], [-6, -12], [-3, -12], [-1, -3]], far: true}]},
    leg: {front: 5, back: -5, hip: 3, upper: 2.5, lower: 2.5, thick: 1.4, spread: 2},
    tail: {x: -8, y: -2, a: 180, draw(S, x, y, a, C) { S.ell(x - 1, y, 2, 2, 0, C.under, 2); }},
    extra(S, at, P, C) { const [a, b] = at(-1.5, -6), [c, d] = at(-2, -10); S.cap(a, b, c, d, 0.5, 0.4, C.inner, 7.9); const [n, m] = at(5, 0.5); S.dot(n, m, '#c86a6a', 8.6, 1); },
    moves: {bite: 'bite', heavy: 'pounce'},
  },
  ram: {
    size: [70, 50], origin: [34, 46],
    col: {body: '#e8e2d4', under: '#d4ccbc', leg: '#6e5a48', foot: '#2a2018', head: '#6e5a48', snout: '#7e6a58', ear: '#6e5a48', eye: '#e8c547', horn: '#a89878'},
    body: {y: -15, rx: 13, ry: 8, cut: 0.6}, rump: {x: -8, y: 0, rx: 8, ry: 8}, chest: {x: 8, y: 0, rx: 7, ry: 7.5},
    neck: {x: 13, y: -4, r: 3}, head: {x: 3, y: 0, rx: 4.5, ry: 3.8, eye: [1.5, -1.5], snout: {x: 6, y: 1.5, rx: 3, ry: 2.4},
      ears: [{pts: [[-3, 0], [-7, 1], [-3, 2]]}], jaw: {x: 3, y: 3, len: 5, r: 1.2}},
    leg: {front: 9, back: -9, hip: 4, upper: 6, lower: 6, thick: 1.8, spread: 2.5},
    tail: {x: -14, y: -2, a: 210, draw(S, x, y, a, C) { const [u, v] = rot(3, 0, a); S.cap(x, y, x + u, y + v, 1.6, 1.4, C.body, 2); }},
    extra(S, at, P, C, onBody) {
      for (let i = -12; i <= 12; i += 3) for (const j of [-7, -3, 1]) { const [x, y] = onBody(i + (j % 2), j); S.dot(x, y, shade(C.body, 0.86), 5.5, 1); }
      for (let k = 0; k < 14; k++) { const a = k * 0.5, r = 4.2 - k * 0.22, [x, y] = at(-1 + Math.cos(a) * r, -2 + Math.sin(a) * r); S.cap(x, y, x, y, 1.5 - k * 0.05, 1.4, k % 3 ? C.horn : shade(C.horn, 0.75), 8.2); }
    },
    moves: {bite: 'gore', heavy: 'charge'},
  },
  slime: {
    size: [56, 56], origin: [28, 50], height: 21,
    col: {body: '#5fd06a', under: '#3ea852', core: '#2e8a40', eye: '#1a2a1a', shine: '#e8ffe8', mouth: '#1a3a1e'},
    build(R, B, P, t) {
      const S = shapes(R), C = B.col, sq = Math.max(0.55, 1 - P.crouch * 0.07 + (P.y < -2 ? 0.12 : 0)), rx = 11.5 / sq * P.stretch, ry = 9.8 * sq, cx = P.x, cy = P.y - ry + 0.5, w = Math.sin(t * 5) * 0.4;
      S.ell(cx, cy, rx + w, ry - w, P.lean * DEG * 0.3, C.body, 5, {under: C.under, cut: 0.45});
      S.ell(cx - 1, cy + 1.5, rx * 0.45, ry * 0.4, 0, C.core, 5.2, {flat: true});
      S.ell(cx - rx * 0.45, cy - ry * 0.45, 2, 1.4, -0.5, C.shine, 5.4, {flat: true});
      for (const ex of [2.5, 6]) { S.ell(cx + ex * sq, cy - 1.5, 1.1, 1.6 * Math.max(0.3, 1 - P.jaw * 0.6), 0, C.eye, 6, {flat: true}); S.dot(cx + ex * sq - 0.4, cy - 2.4, C.shine, 6.1, 0); }
      if (P.jaw > 0.15) S.ell(cx + 4.5 * sq, cy + 2.5, 2.2, 1.6 * P.jaw, 0, C.mouth, 6, {flat: true});
      for (const [dx, k] of [[-6, 0], [5, 1.3]]) S.dot(cx + dx, P.y + Math.round(1 + Math.sin(t * 2 + k)), C.under, 4, 1);
    },
    moves: {bite: 'hop', heavy: 'slam', die: 'melt'},
  },
  ghost: {
    size: [52, 64], origin: [24, 58], height: 34,
    col: {body: '#cfe4ff', under: '#9fbce8', eye: '#1a2440', mouth: '#1a2440', glow: '#7fe3ff'},
    build(R, B, P, t) {
      const S = shapes(R), C = B.col, bob = Math.sin(t * 2.2) * 1.5, x0 = P.x, top = -36 + P.y + bob + P.crouch, lean = P.lean * DEG;
      const at = (x, y) => { const [u, v] = rot(x, y, lean); return [x0 + u, top + 10 + v]; };
      const hem = [];
      for (let i = 0; i <= 8; i++) { const x = -8 + i * 2, y = 18 + Math.sin(t * 6 + i * 1.3) * 1.6 + (i % 2) * 1.5 - (P.fn[0] > 3 ? 3 : 0); hem.push(at(x - (x > 0 ? 0 : 3), y)); }
      S.poly([at(-8.5, 0), at(8.5, 0), ...hem.reverse()], C.body, 4.8, 1);
      S.ell(...at(0, -2), 8.5, 9, lean, C.body, 5, {under: C.under, cut: 0.6});
      const reach = Math.max(0, P.fn[0]) * 0.8;
      for (const [dy, z] of [[4, 4.6], [6, 5.6]]) { const [a, b] = at(5, dy), [c, d] = at(8 + reach, dy + 4 - reach * 0.5); S.cap(a, b, c, d, 1.5, 1.2, z > 5 ? C.body : C.under, z); }
      for (const ex of [1, 5]) S.ell(...at(ex, -3), 1.4, 2.2 + P.jaw, lean, C.eye, 6, {flat: true});
      S.ell(...at(3, 3), 1.6, 0.8 + P.jaw * 2.2, lean, C.mouth, 6, {flat: true});
    },
    moves: {bite: 'bite', heavy: 'pounce', die: 'rise'},
  },
  spider: {
    size: [64, 44], origin: [30, 40], height: 22,
    col: {body: '#2e262c', under: '#3a3038', leg: '#4a3e46', mark: '#c8203a', eye: '#ff3a3a', fang: '#e8e2cc'},
    build(R, B, P, t) {
      const S = shapes(R), C = B.col, lean = P.lean * DEG, cy = -9 + P.y + P.crouch * 0.6, x0 = P.x;
      const on = (x, y) => { const [u, v] = rot(x * P.stretch, y, lean); return [x0 + u, cy + v]; };
      const feet = [[13, P.fn], [7, P.ff], [-1, P.bn], [-8, P.bf]];
      for (const far of [true, false]) {
        feet.forEach(([fx, off], i) => {
          const [hx, hy] = on(3 - i * 1.5, 0), ex = x0 + fx + (far ? 2 : 0) + off[0] * (far ? 0.6 : 1), ey = -off[1], kx = (hx + ex) / 2 + (fx > 3 ? 2 : -2), ky = Math.min(hy, ey) - 9 - (i === 0 ? 1 : 0);
          const col = far ? shade(C.leg, 0.7) : C.leg, z = far ? 1 : 6;
          S.cap(hx, hy, kx, ky, 1.2, 1, col, z); S.cap(kx, ky, ex, ey, 1, 0.6, col, z + 0.1);
        });
        if (far) {
          S.ell(...on(-8, -2), 8.5, 7, lean, C.body, 5, {under: C.under, cut: 0.5});
          const [mx, my] = on(-9, -4); S.poly([[mx - 2, my - 2], [mx + 2, my - 2], [mx, my]], C.mark, 5.5, 0); S.poly([[mx - 2, my + 2], [mx + 2, my + 2], [mx, my]], C.mark, 5.5, 0);
          S.ell(...on(3, 0), 5, 4, lean, C.body, 5.2, {under: C.under, cut: 0.4});
        }
      }
      for (const [ex, ey] of [[6, -2], [7, -1], [5, -1.5]]) S.dot(...on(ex, ey), C.eye, 7, 0);
      const op = P.jaw * 2.5; for (const s of [-1, 1]) { const [a, b] = on(7, 1), [c, d] = on(9, 3 + s * op * 0.5); S.cap(a, b, c, d, 0.7, 0.5, C.fang, 7.1, {tone: 0}); }
    },
    moves: {bite: 'bite', heavy: 'pounce'},
  },
  scorpion: {
    size: [70, 56], origin: [30, 50], height: 26,
    col: {body: '#9a5430', under: '#7a3e22', leg: '#6e3a20', claw: '#a85e36', sting: '#2a1a10', eye: '#1a1010'},
    build(R, B, P, t) {
      const S = shapes(R), C = B.col, lean = P.lean * DEG, cy = -5 + P.y + P.crouch * 0.4, x0 = P.x;
      const on = (x, y) => { const [u, v] = rot(x * P.stretch, y, lean); return [x0 + u, cy + v]; };
      for (const far of [true, false]) for (const [i, fx] of [[0, 5], [1, 0], [2, -5]]) {
        const [hx, hy] = on(fx * 0.6, 1), off = [P.fn, P.ff, P.bn][i], ex = x0 + fx + 3 + (far ? 2 : 0) + off[0], ey = -off[1];
        S.cap(hx, hy, (hx + ex) / 2, hy - 3, 0.8, 0.7, far ? shade(C.leg, 0.7) : C.leg, far ? 1 : 6); S.cap((hx + ex) / 2, hy - 3, ex, ey, 0.7, 0.5, far ? shade(C.leg, 0.7) : C.leg, far ? 1.1 : 6.1);
      }
      for (let i = -6; i <= 6; i += 3) S.ell(...on(i, 0), 3.2, 3.6, lean, i % 2 ? C.body : shade(C.body, 0.92), 5 + i * 0.01, {under: C.under, cut: 0.3});
      let [tx, ty] = on(-8, -1), th = 245 * DEG + lean;
      const curl = (38 + P.tail * 0.5) * DEG;
      for (let i = 0; i < 5; i++) {
        const L = 6 - i * 0.4, nx = tx + Math.cos(th) * L, ny = ty + Math.sin(th) * L;
        S.cap(tx, ty, nx, ny, 2.4 - i * 0.25, 2.2 - i * 0.25, i % 2 ? C.body : shade(C.body, 0.9), 5.5 + i * 0.1);
        tx = nx; ty = ny; th += curl;
      }
      S.poly([[tx, ty - 1.5], [tx + Math.cos(th) * 4, ty + Math.sin(th) * 4], [tx, ty + 1.5]], C.sting, 6.2, 1);
      for (const [far, dy] of [[true, -1], [false, 1]]) {
        const [a, b] = on(6, dy), c = a + 6, d = b - 2, op = 1 + P.jaw * 2.5, col = far ? shade(C.claw, 0.75) : C.claw, z = far ? 4 : 7;
        S.cap(a, b, c, d, 1.2, 1.4, col, z); S.ell(c + 2, d, 2.6, 1.8, 0, col, z + 0.1);
        S.cap(c + 3, d - 0.5, c + 6, d - op, 0.8, 0.5, col, z + 0.2); S.cap(c + 3, d + 0.5, c + 6, d + op * 0.6, 0.8, 0.5, col, z + 0.2);
      }
      S.dot(...on(7, -2), C.eye, 7.5, 1);
    },
    moves: {bite: 'sting', heavy: 'pounce'},
  },
};

const M = (P = {}) => ({...REST, ...P});
const MOVES = {
  bite: R => ({hit: 0.42, track: [[0, M()], [0.2, M({x: -3, crouch: 2, lean: -5, head: -14, tail: 25, bn: [3, 0], bf: [3, 0]})],
    [0.34, M({x: R * 0.85, y: -3, lean: 4, head: 6, jaw: 1, stretch: 1.12, fn: [7, 4], ff: [6, 3], bn: [-6, 2], bf: [-5, 1]}), 'in'],
    [0.42, M({x: R, lean: 5, head: 14, jaw: 0.1, crouch: 1}), 'snap'], [0.54, M({x: R, head: -8, jaw: 0.6, lean: 2})], [0.64, M({x: R, head: 10, jaw: 0})],
    [0.8, M({x: R * 0.5, fn: [-2, 3], bf: [2, 2]})], [1.0, M({fn: [2, 0], bn: [-2, 2]})], [1.1, M()]]}),
  pounce: R => ({hit: 0.62, land: true, track: [[0, M()], [0.3, M({x: -5, crouch: 5, lean: -8, head: -18, tail: 35, fn: [-2, 0], bn: [4, 0], bf: [4, 0]})],
    [0.36, M({x: -4, crouch: 6, lean: -10, head: -20, tail: 40})], [0.48, M({x: R * 0.55, y: -16, lean: -6, head: -4, jaw: 1, stretch: 1.15, fn: [9, 8], ff: [8, 7], bn: [-8, 5], bf: [-7, 5]}), 'out'],
    [0.62, M({x: R, y: 0, lean: 10, head: 18, jaw: 0, crouch: 3, fn: [4, 0], ff: [3, 0]}), 'in'], [0.78, M({x: R, crouch: 2, head: -12, jaw: 0.7})], [0.9, M({x: R, head: 8, jaw: 0})],
    [1.15, M({x: R * 0.4, fn: [-3, 3], bf: [3, 2]})], [1.35, M()]]}),
  gore: R => ({hit: 0.44, track: [[0, M()], [0.22, M({x: -4, crouch: 2, lean: 3, head: 16, tail: 20, bn: [2, 0]})],
    [0.36, M({x: R * 0.8, lean: 6, head: 22, fn: [5, 3], ff: [-3, 0], bn: [-5, 2], bf: [3, 1]}), 'in'], [0.44, M({x: R, lean: -6, head: -28, jaw: 0.4, fn: [2, 2]}), 'snap'],
    [0.58, M({x: R, lean: -3, head: -12})], [0.82, M({x: R * 0.4, fn: [-2, 3], bf: [2, 2]})], [1.0, M()]]}),
  charge: R => ({hit: 0.92, land: true, track: [[0, M()], [0.14, M({x: -3, head: 14, lean: 3, fn: [3, 4]})], [0.26, M({x: -4, head: 16, lean: 4, fn: [-1, 0]}), 'snap'],
    [0.4, M({x: -5, head: 16, lean: 4, fn: [3, 4]})], [0.52, M({x: -6, head: 18, lean: 5, crouch: 2, fn: [-1, 0]}), 'snap'],
    [0.66, M({x: -7, crouch: 3, head: 20, lean: 6, bn: [3, 0], bf: [3, 0]})], [0.84, M({x: R * 0.85, y: -2, head: 24, lean: 8, stretch: 1.1, fn: [7, 4], ff: [5, 3], bn: [-7, 3], bf: [-6, 2]}), 'in'],
    [0.92, M({x: R + 2, lean: -10, head: -32, jaw: 0.5}), 'snap'], [1.08, M({x: R, lean: -4, head: -14})], [1.35, M({x: R * 0.4, fn: [-2, 3], bf: [2, 2]})], [1.55, M()]]}),
  rear: R => ({hit: 0.78, land: true, track: [[0, M()], [0.3, M({x: -3, lean: -38, crouch: 2, head: -10, jaw: 1, fn: [6, 10], ff: [4, 8], tail: 20})],
    [0.5, M({x: R * 0.5, lean: -45, crouch: 1, head: -16, jaw: 1, fn: [8, 14], ff: [6, 12]})], [0.78, M({x: R, lean: 14, head: 16, jaw: 0.3, fn: [6, 0], ff: [5, 0], crouch: 3}), 'in'],
    [0.95, M({x: R, lean: 6, head: 8, crouch: 2})], [1.25, M({x: R * 0.4, fn: [-2, 3], bf: [2, 2]})], [1.45, M()]]}),
  hop: R => ({hit: 0.46, track: [[0, M()], [0.2, M({crouch: 5})], [0.34, M({x: R * 0.6, y: -12, crouch: -2})], [0.46, M({x: R, crouch: 4, jaw: 1}), 'in'], [0.6, M({x: R, crouch: 1})],
    [0.85, M({x: R * 0.4, y: -5})], [1.0, M({crouch: 2})], [1.1, M()]]}),
  slam: R => ({hit: 0.7, land: true, track: [[0, M()], [0.3, M({crouch: 7})], [0.5, M({x: R * 0.6, y: -28, crouch: -3, jaw: 1})], [0.7, M({x: R, crouch: 7}), 'in'],
    [0.85, M({x: R, crouch: 2})], [1.1, M({x: R * 0.4, y: -6})], [1.3, M()]]}),
  melt: () => ({track: [[0, M()], [0.2, M({crouch: 3, jaw: 1})], [0.9, M({crouch: 9, y: 2})]]}),
  rise: () => ({track: [[0, M()], [0.9, M({y: -16, jaw: 1, lean: -8})]]}),
  sting: R => ({hit: 0.42, track: [[0, M()], [0.22, M({x: -2, tail: -25, crouch: 1, jaw: 0.6})], [0.42, M({x: R * 0.75, tail: 55, lean: 4, jaw: 0.2}), 'in'],
    [0.55, M({x: R * 0.75, tail: 45})], [0.8, M({x: R * 0.3, tail: 10})], [1.0, M()]]}),
  recoil: () => ({track: [[0, M()], [0.06, M({x: -4, lean: -9, head: -16, jaw: 0.6, crouch: 1}), 'snap'], [0.2, M({x: -3, lean: -6, head: -8})], [0.42, M()]]}),
  roar: () => ({track: [[0, M()], [0.18, M({crouch: 2, lean: -6, head: -24, jaw: 1, tail: 30})], [0.7, M({crouch: 2, lean: -7, head: -26, jaw: 1, tail: 30})], [0.95, M()]]}),
  die: () => ({track: [[0, M()], [0.12, M({x: -3, lean: -10, head: -22, jaw: 1})], [0.4, M({x: -4, crouch: 4, lean: 6, head: 12, jaw: 0.6, fn: [3, 0], bn: [-2, 0]})],
    [0.62, M({x: -5, crouch: 7, lean: 12, head: 24, jaw: 0.3, tilt: -20, fn: [6, 2], bn: [-4, 2]}), 'in'], [0.9, M({x: -5, crouch: 7, lean: 12, head: 26, tilt: -24, fn: [7, 3], ff: [5, 2], bn: [-5, 3], bf: [-3, 2]})]]}),
};
const lerp = (a, b, u) => a + (b - a) * u;
const ease = {in: u => u * u, out: u => 1 - (1 - u) * (1 - u), line: u => u};
function poseOn(track, t) {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, a] = track[i], [t1, b, how] = track[i + 1];
    if (t >= t1) continue;
    if (how === 'snap') return a;
    const e = ease[how] ?? (u => u * u * (3 - 2 * u)), held = t0 + Math.floor((t - t0) * 12 + 1e-6) / 12;
    const u = e((held - t0) / (t1 - t0)), w = e((t - t0) / (t1 - t0)), out = {};
    for (const k of Object.keys(REST)) out[k] = Array.isArray(a[k]) ? [lerp(a[k][0], b[k][0], u), lerp(a[k][1], b[k][1], u)] : lerp(a[k], b[k], k === 'x' || k === 'y' ? w : u);
    return out;
  }
  return track[track.length - 1][1];
}

export class Beast {
  constructor(kind) {
    this.kind = kind; this.B = BEASTS[kind];
    const [w, h] = this.B.size, [ox, oy] = this.B.origin;
    this.R = new Raster(w, h, ox, oy); this.size = [w, h]; this.t = 0; this.move = null; this.tint = null;
    this.canvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), {width: w, height: h}) : null;
    this.cx = this.canvas?.getContext('2d'); this.img = this.cx?.createImageData(w, h);
    this.height = this.B.height ?? Math.round(-(this.B.body.y - this.B.body.ry) + 4);
  }
  play(name, reach = 0) {
    const id = this.B.moves[name] ?? name, m = MOVES[id](reach);
    this.move = {...m, id, final: name === 'die', t: 0, end: m.track[m.track.length - 1][0], landed: false};
    return new Promise(go => { this.move.go = go; if (m.hit == null) setTimeout(go, 0); });
  }
  get dying() { return !!this.move?.final; }
  update(dt) {
    this.t += dt;
    const m = this.move;
    if (!m) return;
    m.t += dt;
    if (m.hit != null && !m.landed && m.t >= m.hit) { m.landed = true; m.go?.({land: m.land}); }
    if (m.t >= m.end && !m.final) { m.go?.({}); this.move = null; }
  }
  pose() {
    if (this.move) return poseOn(this.move.track, this.move.t);
    const t = this.t;
    return M({y: Math.round(Math.sin(t * 2.6) * 0.6), tail: Math.sin(t * 3.1) * 10, head: Math.sin(t * 1.3) * 3, jaw: this.B === BEASTS.wolf ? Math.max(0, Math.sin(t * 2.6)) * 0.25 : 0});
  }
  get dx() { return this.pose().x; }
  draw(ctx, x, ground, {flip = true, white = 0, red = 0, alpha = 1, tint = null} = {}) {
    if (!this.cx) return;
    const P = this.pose(), R = this.R;
    R.clear(); partN = 0;
    (this.B.build ?? quadruped)(R, this.B, P, this.t);
    const data = this.img.data, W = R.w, H = R.h, tilt = (P.tilt ?? 0) * DEG;
    data.fill(0);
    const ink = new Map();
    const colourOf = i => {
      let c = shade(R.col[i], TONES[R.tone[i]]);
      const z = R.z[i], x = i % W;
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < R.col.length && R.col[j] && R.part[j] !== R.part[i] && R.z[j] > z + 0.6 && Math.abs((j % W) - x) <= 1) { c = shade(R.col[i], TONES[3]); break; }
      if (tint) c = mix(c, tint, 0.35);
      if (white > 0) c = mix(c, '#ffffff', 0.85); else if (red > 0) c = mix(c, '#ff2040', 0.5);
      return c;
    };
    const out = new Array(W * H).fill(null);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (R.col[i]) { out[i] = colourOf(i); continue; }
      let n = null;
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < R.col.length && R.col[j] && Math.abs((j % W) - x) <= 1) { n = R.col[j]; break; }
      if (n) { let c = ink.get(n); if (!c) ink.set(n, (c = mix(shade(n, 0.32), '#120a0c', 0.4))); out[i] = white > 0 ? mix(c, '#ffffff', 0.6) : c; }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let i = y * W + x;
      if (tilt) { const [u, v] = rot(x - R.ox, y - R.oy, -tilt), X = Math.round(u + R.ox), Y = Math.round(v + R.oy); i = X < 0 || Y < 0 || X >= W || Y >= H ? -1 : Y * W + X; }
      const c = i >= 0 ? out[i] : null, k = (y * W + x) * 4;
      if (!c) continue;
      const [r, g, b] = rgb(c);
      data[k] = r; data[k + 1] = g; data[k + 2] = b; data[k + 3] = 255;
    }
    this.cx.putImageData(this.img, 0, 0);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    const px = Math.round(x + (flip ? -P.x : P.x));
    if (flip) { ctx.translate(px + R.ox, 0); ctx.scale(-1, 1); ctx.drawImage(this.canvas, 0, ground - R.oy); }
    else ctx.drawImage(this.canvas, px - R.ox, ground - R.oy);
    ctx.restore();
  }
}

export const STANDERS = {
  skeleton: {
    weapon: 'sword', moves: ['melee/sword-slash', 'melee/double-slash'], scale: 1, death: 'shatter', deathPal: 'bone',
    metal: '#8a8270',
    wear(P, part, c, r) {
      const bone = '#e8e2cc', gap = '#2a2420', joint = '#a8a290';
      if (part === P.face) return c === 14 && r === 4 ? '#ff4a3a' : r === 6 ? (c % 2 ? bone : gap) : c === 14 && r === 5 ? gap : bone;
      if (part === P.head) return bone;
      if (part === P.neck) return r % 2 ? gap : joint;
      if (part === P.chest || part === P.waist) return c === 12 ? joint : r >= 17 ? bone : r % 2 ? gap : bone;
      if (part === P.elbowN || part === P.elbowF || part === P.kneeN || part === P.kneeF) return joint;
      if (part === P.foreN || part === P.foreF || part === P.shinN || part === P.shinF) return (c + r) % 3 === 0 ? joint : bone;
      if (part === P.handN || part === P.handF || part === P.footN || part === P.footF) return joint;
      return bone;
    },
    hat: {a: ['..HHHHH..', '.HHHhHHH.', '.hh...hh.'], pal: {H: '#7a6a52', h: '#5a4a3a'}},
  },
  chief: {
    weapon: 'greatsword', moves: ['melee/heavy-cleave', 'moves/ground-pound'], critFx: 'slam', scale: 1.45, cry: true,
    metal: '#c9a23a',
    wear(P, part, c, r) {
      const skin = '#6a9a46', hide = '#6a4428', strap = '#3a2616', stud = '#c9a23a';
      if (part === P.face) return c === 14 && r === 4 ? '#ffd23a' : r === 6 && (c === 14 || c === 12) ? '#f4efe0' : skin;
      if (part === P.head) return r <= 1 && c >= 11 && c <= 13 ? '#1a1410' : skin;
      if (part === P.neck) return skin;
      if (part === P.chest || part === P.waist) {
        if (r >= 17) return c === 13 ? stud : '#8a6a3a';
        if (Math.abs(c - 12 - (r - 10) * 0.5) < 1 || Math.abs(c - 14 + (r - 10) * 0.5) < 1) return (r % 3 === 0) ? stud : strap;
        return c >= 10 && c <= 15 && r <= 12 ? skin : hide;
      }
      if (part === P.upperN || part === P.upperF || part === P.elbowN || part === P.elbowF) return skin;
      if (part === P.foreN || part === P.foreF) return r >= 15 ? strap : skin;
      if (part === P.handN || part === P.handF) return shade(skin, 0.85);
      if (part === P.shinN || part === P.shinF) return r >= 33 ? '#2a1a10' : '#4a3020';
      if (part === P.footN || part === P.footF) return '#2a1a10';
      return '#4a3020';
    },
    hat: {a: ['w.......w', 'ww.MMM.ww', '.wMMMMMw.', '..MmmmM..'], pal: {M: '#8a8f9c', m: '#5f636e', w: '#f4efe0'}},
    pad: {a: ['.w.w.', 'FFFFF', 'FFFFF', 'fffff'], pal: {F: '#7a5a3a', f: '#4a3420', w: '#f4efe0'}},
  },
  zombie: {
    moves: ['melee/claw-swipe', 'melee/uppercut'], scale: 1, death: 'rot', deathPal: 'rot', metal: '#5a6b8c',
    wear(P, part, c, r) {
      const skin = '#7fae5c', rot = '#5e8a44', shirt = '#5a6b8c', torn = '#3a4560';
      if (part === P.face) return c === 14 && r === 4 ? '#c8203a' : r === 6 && c >= 13 ? '#2a3020' : (c + r) % 5 === 0 ? rot : skin;
      if (part === P.head) return r <= 2 ? (c % 3 === 0 ? '#2e4a24' : '#3e5a2e') : skin;
      if (part === P.neck) return rot;
      if (part === P.chest || part === P.waist) return r >= 17 ? '#4a3f35' : (c * 7 + r * 3) % 11 === 0 ? skin : (c + r) % 4 === 0 ? torn : shirt;
      if (part === P.upperN || part === P.upperF || part === P.elbowN || part === P.elbowF) return r % 3 ? shirt : torn;
      if (part === P.foreN || part === P.foreF || part === P.handN || part === P.handF) return (c + r) % 4 === 0 ? rot : skin;
      if (part === P.footN || part === P.footF) return '#2a2420';
      return r >= 33 ? skin : '#4a3f35';
    },
  },
  vampire: {
    moves: ['melee/claw-swipe', 'melee/dagger-flurry'], scale: 1, death: 'ash', deathPal: 'ash', metal: '#c8203a',
    wear(P, part, c, r) {
      const skin = '#e8dcd8', coat = '#1d1620', red = '#a8182e';
      if (part === P.face) return c === 14 && r === 4 ? '#ff2a3a' : r === 6 && c === 14 ? '#f4efe0' : skin;
      if (part === P.head) return r <= 3 || c <= 11 ? '#14101a' : skin;
      if (part === P.neck) return skin;
      if (part === P.chest || part === P.waist) return r >= 17 ? '#2a2030' : c >= 14 && c <= 15 && r <= 12 ? '#e8e2dc' : c === 13 && r <= 15 ? red : coat;
      if (part === P.handN || part === P.handF) return skin;
      if (part === P.footN || part === P.footF) return '#100c14';
      return part === P.foreN || part === P.foreF ? (r >= 17 ? '#e8e2dc' : coat) : part >= P.thighN ? '#2a2030' : coat;
    },
    pad: {a: ['r..', 'Rr.', 'RR.'], pal: {R: '#1d1620', r: '#a8182e'}},
    cape: '#5a0e18',
  },
  lich: {
    moves: ['moves/ice-lance-throw', 'moves/ice-lance-throw'], critFx: 'spikes', scale: 1.05, death: 'dark', metal: '#e8c547',
    wear(P, part, c, r) {
      const bone = '#c8c2ac', robe = '#3a2a5a', trim = '#e8c547', dark = '#22183a';
      if (part === P.face) return c === 14 && r === 4 ? '#7fe3ff' : r === 6 ? (c % 2 ? bone : '#1a1410') : c === 14 && r === 5 ? '#1a1410' : bone;
      if (part === P.head) return r <= 3 || c <= 11 ? robe : bone;
      if (part === P.neck) return dark;
      if (part === P.chest || part === P.waist) return c === 13 ? trim : r >= 17 ? trim : (c + r * 2) % 9 === 0 ? '#b48cff' : robe;
      if (part === P.handN || part === P.handF) return bone;
      if (part === P.foreN || part === P.foreF) return r >= 16 ? trim : robe;
      if (part === P.footN || part === P.footF) return dark;
      return part >= P.thighN ? (r >= 34 ? dark : robe) : robe;
    },
    hat: {a: ['.g.g.g.', '.ggggg.', '..gcg..'], pal: {g: '#e8c547', c: '#7fe3ff'}},
    cape: '#2a1e44',
  },
  imp: {
    moves: ['melee/claw-swipe', 'moves/fireball-throw'], scale: 0.85, death: 'burst', metal: '#ffb02e',
    wear(P, part, c, r) {
      const skin = '#d4382e', dark = '#8a1e18';
      if (part === P.face) return c === 14 && r === 4 ? '#f2c94c' : r === 6 && c >= 13 ? '#f4efe0' : skin;
      if (part === P.chest || part === P.waist) return r >= 17 ? '#3a1a10' : (c === 12 || c === 15) && r >= 10 ? dark : skin;
      if (part === P.footN || part === P.footF || part === P.handN || part === P.handF) return '#3a1010';
      if (part === P.shinN || part === P.shinF) return dark;
      return skin;
    },
    hat: {a: ['h.....h', 'hh...hh', '.h...h.'], pal: {h: '#f4e6c8'}},
    wings: {a: [['b...............', 'bb..........b...', 'bmb........bb...', 'bmmb......bmb...', 'bmmmb....bmmb...', '.bmmmb..bmmmb..b', '.bmmmmbbmmmmb.bb', '..bmmmmmmmmmmbmb', '...bmmmmmmmmmmmb', '....bbbbbbbbbbbb'],
      ['................', '................', '................', '................', 'bbb.............', 'bmmbbb......bbbb', '.bmmmmbbbbbbmmmb', '..bmmmmmmmmmmmmb', '...bmmmmmmmmmmmb', '....bbbbbbbbbbbb']], pal: {b: '#4a1010', m: '#8a2a20'}},
    tail: {a: ['t.......', 'tt......', '.t......', '..t.....', '...tttt.'], pal: {t: '#8a1e18'}},
  },
  gargoyle: {
    moves: ['melee/claw-swipe', 'moves/ground-pound'], scale: 1.15, death: 'rubble', metal: '#ff6b3d',
    wear(P, part, c, r) {
      const stone = '#6e6684', dark = '#4a4458', light = '#8a82a0';
      if (part === P.face) return c === 14 && r === 4 ? '#ff6b3d' : r === 6 && c >= 13 ? dark : stone;
      const crack = (c * 5 + r * 7) % 13 === 0;
      if (part === P.chest || part === P.waist) return crack ? dark : r % 4 === 0 ? light : stone;
      if (part === P.handN || part === P.handF || part === P.footN || part === P.footF) return dark;
      return crack ? dark : stone;
    },
    hat: {a: ['H.......H', '.H.....H.', '.HH...HH.'], pal: {H: '#3a3446'}},
    wings: {a: [['b...............', 'bb..........b...', 'bmb........bb...', 'bmmb......bmb...', 'bmmmb....bmmb...', '.bmmmb..bmmmb..b', '.bmmmmbbmmmmb.bb', '..bmmmmmmmmmmbmb', '...bmmmmmmmmmmmb', '....bbbbbbbbbbbb'],
      ['................', '................', '................', '................', 'bbb.............', 'bmmbbb......bbbb', '.bmmmmbbbbbbmmmb', '..bmmmmmmmmmmmmb', '...bmmmmmmmmmmmb', '....bbbbbbbbbbbb']], pal: {b: '#221c2c', m: '#3e3850'}},
  },
  dryad: {
    weapon: 'hammer', moves: ['melee/hammer-smash', 'melee/hammer-smash'], critFx: 'slam', scale: 1.35, death: 'rot', deathPal: 'rot', metal: '#ffc85a',
    wear(P, part, c, r) {
      const bark = '#6b4a2e', dark = '#4a3220', light = '#8a6a44', leaf = '#5c9a42', leafD = '#3e7a34';
      if (part === P.face) return c === 14 && r === 4 ? '#ffc85a' : r <= 2 ? leaf : bark;
      if (part === P.head) return r <= 3 ? ((c + r) % 3 ? leaf : leafD) : bark;
      const ring = (c + Math.floor(r / 2)) % 4 === 0;
      if (part === P.chest || part === P.waist) return r <= 5 ? (c % 3 ? leaf : leafD) : ring ? dark : bark;
      if (part === P.upperN || part === P.upperF) return r <= 6 ? leaf : ring ? dark : light;
      return ring ? dark : bark;
    },
  },
  golem: {
    weapon: 'hammer', moves: ['melee/hammer-smash', 'melee/hammer-smash'], critFx: 'slam', scale: 1.35, death: 'rubble', metal: '#7fe3ff',
    wear(P, part, c, r) {
      const stone = '#8d8a82', dark = '#6d6a64', light = '#a8a59c', moss = '#5c8a3a';
      if (part === P.face) return c === 14 && r === 4 ? '#7fe3ff' : r <= 2 ? moss : stone;
      if (part === P.head) return r <= 2 ? moss : stone;
      const block = (Math.floor(c / 3) + Math.floor(r / 3)) % 2;
      if (part === P.chest || part === P.waist) return r <= 8 && c >= 9 && c <= 12 ? moss : c === 13 && r === 12 ? '#7fe3ff' : block ? stone : light;
      if (part === P.upperN || part === P.upperF) return r <= 9 ? moss : block ? stone : dark;
      return block ? stone : dark;
    },
  },
};

export const SKILL_FX = {rage: 'fire/spirit-flame', ward: 'arcane/rune-circle', drain: 'shadow/soul-drain', frost: 'ice/frost-breath',
  chilled: 'ice/snowflake-burst', split: 'explosions/implosion', rot: 'spawn/dissolve-burn', ash: 'spawn/disintegrate', dark: 'shadow/dark-explosion', burst: 'explosions/small-explosion', rubble: 'explosions/dirt-explosion', landing: 'impacts/blunt-hit', spikes: 'ice/ice-spikes', slam: 'impacts/ground-slam', shatter: 'spawn/shatter-death'};
export const SKILL_PAL = {
  rage: ['#1a0204', '#4a060a', '#8a0c12', '#c81818', '#ff3a2a', '#ff7a4a', '#ffc08a', '#fff0d8'],
  ward: ['#1a1206', '#4a3410', '#86621a', '#c49a2a', '#f0c84a', '#ffe08a', '#fff4c8', '#ffffff'],
  rot: ['#0a1408', '#1a2a12', '#2e4a24', '#4a6e34', '#7fae5c', '#a8d080', '#d8f0b0', '#f4ffe0'],
  ash: ['#0a0608', '#1d1620', '#3a2a30', '#5a0e18', '#a8182e', '#c8a8a0', '#e8dcd8', '#ffffff'],
  bone: ['#1a1410', '#3a3428', '#6a6458', '#a8a290', '#c8c2ac', '#e8e2cc', '#f4efe0', '#ffffff'],
};
export const TINT = {enraged: '#ff3a2a', chilling: '#7fd8ff'};
export {mix, shade};

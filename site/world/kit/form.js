import { mix, clamp, ease, rand } from "./deps.js";

const n3 = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
export const KEY = n3(-0.5, 0.72, 0.48);
export const FILL = n3(0.85, 0.1, 0.5);
export const BANDS = [0.2, 0.36, 0.52, 0.68, 0.84];

export const inPoly = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

export function spline(pts, closed = true, n = 4) {
  const out = [], N = pts.length, at = (i) => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[N - 1]);
  return out;
}

export function ik2(ax, ay, tx, ty, l1, l2, bend) {
  const dx = tx - ax, dy = ty - ay, D = Math.hypot(dx, dy) || 1e-6;
  const d = clamp(D, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01), a = Math.atan2(dy, dx);
  const b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ang = a + bend * b;
  return { j: [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1], e: [ax + (dx / D) * d, ay + (dy / D) * d] };
}

export const turn = (x, y, a, ox = 0, oy = 0) => {
  const c = Math.cos(a), s = Math.sin(a), dx = x - ox, dy = y - oy;
  return [ox + dx * c - dy * s, oy + dx * s + dy * c];
};

export function tufts(F, pts, i0, i1, step, h, inside, seed = 0, w = 1.3, sweep = 0.9) {
  let acc = step * 0.5, k = 0;
  for (let i = Math.max(1, i0); i <= Math.min(pts.length - 1, i1); i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-6) continue;
    const tx = (bx - ax) / L, ty = (by - ay) / L;
    for (acc += L; acc >= step; acc -= step, k++) {
      const u = (i - i0) / Math.max(1, i1 - i0), f = 1 - (acc - step) / L, x = ax + (bx - ax) * clamp(f), y = ay + (by - ay) * clamp(f);
      let nx = -ty, ny = tx;
      if (inside(x + nx * 1.5, y + ny * 1.5)) (nx = -nx), (ny = -ny);
      const hh = (typeof h === "function" ? h(u) : h) * (0.75 + rand(seed, k) * 0.5);
      if (hh < 0.4) continue;
      const back = tx < 0 ? 1 : -1;
      F.poly([[x - tx * w, y - ty * w], [x + tx * w, y + ty * w], [x + nx * hh + tx * back * hh * sweep, y + ny * hh + ty * back * hh * sweep]]);
    }
  }
}

export function puff(p, x, y, age, life, seed, size, cols, vx = 0) {
  if (age < 0 || age >= life) return;
  const k = age / life, e = ease.outCubic(k), a = Math.pow(1 - k, 1.4);
  for (let i = 0; i < 7; i++) {
    const r1 = rand(seed, i, 1), r2 = rand(seed, i, 2), r3 = rand(seed, i, 3);
    const ang = -Math.PI / 2 + (r1 - 0.5) * 2.6, sp = size * (0.5 + r2 * 0.9);
    const px = x + Math.cos(ang) * sp * e + vx * age, py = y - 0.5 + Math.sin(ang) * sp * e * 0.55 - k * size * 0.35;
    const r = (0.6 + r3 * size * 0.3) * (1 - k * 0.35), c = cols[clamp(Math.round(1 + (1 - k) * (cols.length - 2) * (0.5 + r3 * 0.5)), 0, cols.length - 1)];
    for (let yy = -1; yy <= 1; yy++)
      for (let xx = -1; xx <= 1; xx++) if (xx * xx + yy * yy <= r * r + 0.3) p.dot(px + xx, py + yy, yy < 0 ? cols[cols.length - 1] : c, a * (yy < 0 ? 0.5 : 0.75));
  }
}

export class Form {
  constructor(x0, y0, w, h) {
    Object.assign(this, { x0, y0, w, h });
    const N = w * h;
    this.rid = new Uint8Array(N);
    this.band = new Uint8Array(N);
    this.lay = new Uint8Array(N);
    this.cast = new Uint8Array(N);
    this.flat = new Uint32Array(N);
    this.nx = new Float32Array(N);
    this.ny = new Float32Array(N);
    this.nz = new Float32Array(N);
    this.m = new Uint8Array(N);
    this.d = new Float32Array(N);
    this.hh = new Float32Array(N);
    this.tmp = new Float32Array(N);
    this.ramps = [];
    this.rampIx = new Map();
    this.layer = 1;
    this.box = [0, 0, -1, -1];
    this.bumps = [];
  }
  rampId(r) {
    let k = this.rampIx.get(r);
    if (k == null) (k = this.ramps.length), this.ramps.push(r), this.rampIx.set(r, k);
    return k + 1;
  }
  clear() {
    this.rid.fill(0);
    this.flat.fill(0);
    this.lay.fill(0);
    this.cast.fill(0);
    this.layer = 1;
    this.begin();
    return this;
  }
  at(x, y) {
    const ix = Math.floor(x) - this.x0, iy = Math.floor(y) - this.y0;
    return ix < 0 || iy < 0 || ix >= this.w || iy >= this.h ? -1 : iy * this.w + ix;
  }
  begin() {
    const [x0, y0, x1, y1] = this.box;
    for (let y = y0; y <= y1; y++) this.m.fill(0, y * this.w + x0, y * this.w + x1 + 1);
    this.box = [this.w, this.h, -1, -1];
    this.bumps.length = 0;
    return this;
  }
  fillBox(X0, Y0, X1, Y1, test) {
    const b = this.box;
    const ix0 = Math.max(0, Math.floor(X0) - this.x0), iy0 = Math.max(0, Math.floor(Y0) - this.y0);
    const ix1 = Math.min(this.w - 1, Math.floor(X1) - this.x0), iy1 = Math.min(this.h - 1, Math.floor(Y1) - this.y0);
    for (let iy = iy0; iy <= iy1; iy++)
      for (let ix = ix0; ix <= ix1; ix++) {
        if (!test(this.x0 + ix + 0.5, this.y0 + iy + 0.5)) continue;
        this.m[iy * this.w + ix] = 1;
        if (ix < b[0]) b[0] = ix;
        if (iy < b[1]) b[1] = iy;
        if (ix > b[2]) b[2] = ix;
        if (iy > b[3]) b[3] = iy;
      }
    return this;
  }
  ellipse(cx, cy, rx, ry, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot), R = Math.max(rx, ry) + 1;
    return this.fillBox(cx - R, cy - R, cx + R, cy + R, (x, y) => {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
      return u * u + v * v <= 1;
    });
  }
  poly(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    return this.fillBox(x0, y0, x1, y1, (x, y) => inPoly(pts, x, y));
  }
  tube(pts, rs) {
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], r0 = rs[k - 1], r1 = rs[k], R = Math.max(r0, r1) + 1;
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
      this.fillBox(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, (x, y) => {
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / L2), r = r0 + (r1 - r0) * t;
        return Math.hypot(x - ax - dx * t, y - ay - dy * t) <= r;
      });
    }
    return this;
  }
  bump(cx, cy, rx, ry, amp, rot = 0) {
    this.bumps.push([cx, cy, rx, ry, amp, Math.cos(rot), Math.sin(rot)]);
    return this;
  }
  has(x, y) {
    const i = this.at(x, y);
    return i >= 0 && this.m[i] === 1;
  }
  paint({ R = 3, mat, jag = null, far = 0, lift = 0, cast = 1, slope = 1, amb = 0.03 }) {
    const { w, m, d, hh, tmp } = this, [bx0, by0, bx1, by1] = this.box;
    if (bx1 < bx0) return this.begin();
    const X0 = Math.max(0, bx0 - 1), Y0 = Math.max(0, by0 - 1), X1 = Math.min(w - 1, bx1 + 1), Y1 = Math.min(this.h - 1, by1 + 1);
    const BIG = 1e6, get = (ix, iy) => (ix < X0 || iy < Y0 || ix > X1 || iy > Y1 ? 0 : d[iy * w + ix]);
    for (let iy = Y0; iy <= Y1; iy++) for (let ix = X0; ix <= X1; ix++) d[iy * w + ix] = m[iy * w + ix] ? BIG : 0;
    for (let iy = Y0; iy <= Y1; iy++)
      for (let ix = X0; ix <= X1; ix++) {
        const i = iy * w + ix;
        if (!m[i]) continue;
        d[i] = Math.min(d[i], get(ix - 1, iy) + 1, get(ix, iy - 1) + 1, get(ix - 1, iy - 1) + 1.414, get(ix + 1, iy - 1) + 1.414);
      }
    for (let iy = Y1; iy >= Y0; iy--)
      for (let ix = X1; ix >= X0; ix--) {
        const i = iy * w + ix;
        if (!m[i]) continue;
        d[i] = Math.min(d[i], get(ix + 1, iy) + 1, get(ix, iy + 1) + 1, get(ix + 1, iy + 1) + 1.414, get(ix - 1, iy + 1) + 1.414);
      }
    for (let iy = Y0; iy <= Y1; iy++)
      for (let ix = X0; ix <= X1; ix++) {
        const i = iy * w + ix;
        if (!m[i]) continue;
        const q = 1 - Math.min(d[i], R) / R;
        let h = R * Math.sqrt(1 - q * q);
        const x = this.x0 + ix + 0.5, y = this.y0 + iy + 0.5;
        for (const [cx, cy, rx, ry, amp, c, s] of this.bumps) {
          const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, r2 = u * u + v * v;
          if (r2 < 1) h += amp * (1 - r2) * (1 - r2);
        }
        hh[i] = h;
      }
    for (let iy = Y0; iy <= Y1; iy++)
      for (let ix = X0; ix <= X1; ix++) {
        const i = iy * w + ix;
        if (!m[i]) continue;
        let s = hh[i] * 2, n = 2;
        for (const j of [i - 1, i + 1, i - w, i + w]) if (m[j]) (s += hh[j]), n++;
        tmp[i] = s / n;
      }
    const lay = this.layer++;
    for (let iy = Y0; iy <= Y1; iy++)
      for (let ix = X0; ix <= X1; ix++) {
        const i = iy * w + ix;
        if (!m[i]) continue;
        const h = tmp[i], hv = (j) => (m[j] ? tmp[j] : h * 0.2);
        const dx = (hv(i + 1) - hv(i - 1)) * 0.5 * slope, dy = (hv(i + w) - hv(i - w)) * 0.5 * slope;
        const [nx, ny, nz] = n3(-dx, dy, 1);
        const x = this.x0 + ix + 0.5, y = this.y0 + iy + 0.5;
        const lam = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]), fil = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]);
        const s = amb + 0.95 * lam + 0.24 * fil - far * 0.16 + lift + (jag ? jag(x, y) : 0);
        let b = 1;
        for (const t of BANDS) if (s > t) b++;
        this.rid[i] = this.rampId(mat(x, y));
        this.band[i] = b;
        this.lay[i] = lay;
        this.cast[i] = cast;
        this.flat[i] = 0;
        this.nx[i] = nx;
        this.ny[i] = ny;
        this.nz[i] = nz;
      }
    return this.begin();
  }
  set(x, y, c) {
    const i = this.at(x, y);
    if (i < 0 || !c) return;
    this.flat[i] = c;
    this.lay[i] = 255;
    if (!this.rid[i]) (this.rid[i] = 255), (this.nz[i] = 1), (this.nx[i] = this.ny[i] = 0);
  }
  shift(x, y, k) {
    const i = this.at(x, y);
    if (i >= 0 && this.rid[i] && this.rid[i] !== 255 && !this.flat[i]) this.band[i] = clamp(this.band[i] - k, 1, 6);
  }
  filled(x, y) {
    const i = this.at(x, y);
    return i >= 0 && this.rid[i] > 0;
  }
  contact() {
    const { w, h, rid, lay, cast, band, flat } = this, under = new Uint8Array(w * h);
    for (let iy = 1; iy < h; iy++)
      for (let ix = 1; ix < w; ix++) {
        const i = iy * w + ix;
        if (!rid[i] || flat[i]) continue;
        for (const j of [i - w - 1, i - w, i - 1]) if (rid[j] && cast[j] && lay[j] > lay[i] && lay[j] !== 255) under[i] = 1;
      }
    for (let i = 0; i < w * h; i++) if (under[i]) band[i] = Math.max(1, band[i] - 1);
  }
  resolve(g, { lights = null, rim = null, rimK = 0.3, ink = null, clipY = null, alpha = 1 } = {}) {
    const { w, h, rid, band, flat, ramps } = this;
    g.clear();
    if (clipY != null) for (let iy = Math.max(0, Math.ceil(clipY) - this.y0); iy < h; iy++) rid.fill(0, iy * w, iy * w + w);
    for (let iy = 0; iy < h; iy++)
      for (let ix = 0; ix < w; ix++) {
        const i = iy * w + ix;
        if (!rid[i]) continue;
        const x = this.x0 + ix, y = this.y0 + iy;
        if (flat[i]) {
          g.set(x, y, flat[i], 1, this.lay[i]);
          continue;
        }
        const ramp = ramps[rid[i] - 1];
        let b = band[i], col;
        if (lights && lights.length) {
          let add = 0, tr = 0, tg = 0, tb = 0;
          for (const L of lights) {
            const dx = L.x - (x + 0.5), dy = (y + 0.5) - L.y, dz = L.z ?? 16, dd = Math.hypot(dx, dy, dz);
            const lam = Math.max(0, (this.nx[i] * dx + this.ny[i] * dy + this.nz[i] * dz) / dd);
            const k = (L.power ?? 1) * lam / (1 + (dd / (L.r ?? 32)) ** 2);
            add += k;
            const c = L.color ?? 0xffffffff;
            tr += (c & 255) * k, tg += ((c >>> 8) & 255) * k, tb += ((c >>> 16) & 255) * k;
          }
          b = Math.min(6, b + Math.round(add * 3));
          col = ramp[b];
          if (add > 0.02) {
            const tint = (255 << 24) | ((Math.round(tb / add) & 255) << 16) | ((Math.round(tg / add) & 255) << 8) | (Math.round(tr / add) & 255);
            col = mix(col, tint, clamp(add * 0.45, 0, 0.5));
          }
        } else col = ramp[b];
        g.set(x, y, col, alpha, this.lay[i]);
      }
    const src = g.c.slice();
    for (let iy = 0; iy < h; iy++)
      for (let ix = 0; ix < w; ix++) {
        const i = iy * w + ix;
        if (src[i]) continue;
        const down = iy < h - 1 && rid[i + w], left = ix > 0 && rid[i - 1], right = ix < w - 1 && rid[i + 1], up = iy > 0 && rid[i - w];
        if (!(down || left || right || up)) continue;
        const j = down ? i + w : right ? i + 1 : left ? i - 1 : i - w, r = rid[j] === 255 ? null : ramps[rid[j] - 1];
        let c = r ? r[0] : ink;
        if (down && r && rim) c = mix(r[1], rim, rimK);
        if (c) g.set(this.x0 + ix, this.y0 + iy, c, Math.min(1, alpha + 0.15), 254);
      }
  }
}

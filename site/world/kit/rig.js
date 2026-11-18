import { clamp, lerp, ease, wrap } from "./deps.js";
import { ik2 } from "./form.js";

export const bump = (x, a, b) => (x <= a || x >= b ? 0 : Math.sin((Math.PI * (x - a)) / (b - a)));
export const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export const jerk = (age, back = 3.2) => (age < 0 ? 0 : age < 0.06 ? age / 0.06 : Math.exp(-(age - 0.06) * back));

export function makeReel(parts) {
  const REEL_LEN = parts.reduce((s, [, d]) => s + d, 0);
  return {
    REEL: parts.map(([state, dur]) => ({ state, dur })),
    REEL_LEN,
    reelAt(t) {
      let u = wrap(t, REEL_LEN);
      for (const [s, d] of parts) {
        if (u < d) return [s, u, d];
        u -= d;
      }
      return ["idle", 0, 1];
    },
  };
}

export function beastFx(meta, draw) {
  return {
    meta: { loop: true, fps: 30, bg: "ground", ...meta },
    create(o) {
      let t = (o.seed ?? 1) * 0.37;
      return {
        update(dt) {
          t += dt;
        },
        draw(p) {
          draw(p, o, t);
        },
      };
    },
  };
}

export function cycle(P, g, home, t, speed, each = null) {
  const period = speed ? clamp(g.L / (g.duty * speed), g.cad * 0.6, g.cad * 2.2) : g.cad;
  const ph = wrap(t / period, 1), vGround = -g.L / (g.duty * period);
  for (const leg of Object.keys(g.off)) {
    const p = wrap(ph - g.off[leg], 1);
    let x, y = 0, q = -1;
    if (p < g.duty) x = g.L / 2 - (g.L * p) / g.duty;
    else {
      q = (p - g.duty) / (1 - g.duty);
      x = -g.L / 2 + g.L * ease.inOutSine(q);
      y = -(g.lift[leg] ?? 2) * Math.sin(Math.PI * q);
    }
    P.feet[leg] = [home[leg] + x, y];
    each?.(leg, { p, q, period, vGround });
  }
  return { ph, period, vGround };
}
export const gaitSpeed = (g, speed = null) => (g ? speed ?? g.L / (g.duty * g.cad) : 0);

export function bipedRig(S) {
  const [hf, hk] = S.hunch ?? [-8, 2.6];
  const curl = (ty, P) => (ty < hf ? ((hf - ty) / 10) ** 2 * hk * (P.hunch ?? 1) : 0);
  const frame = (P) => {
    const hx = P.x, hy = -S.hipY + P.y, c = Math.cos(P.lean), s = Math.sin(P.lean);
    const to = (tx, ty) => {
      const x = tx + curl(ty, P);
      return [hx + x * c - ty * s, hy + x * s + ty * c];
    };
    const from = (X, Y) => {
      const dx = X - hx, dy = Y - hy, x = dx * c + dy * s, ty = -dx * s + dy * c;
      return [x - curl(ty, P), ty];
    };
    return { to, from };
  };
  const armOf = (P, T, side) => {
    const sh = T(...S.sh[side]), [dx, dy] = P.hand[side];
    const { j, e } = ik2(sh[0], sh[1], sh[0] + dx, sh[1] + dy, S.upper, S.fore, 1);
    return { S: sh, E: j, W: e, curl: P.curl?.[side] ?? 0.5, far: side === "f", side };
  };
  const legOf = (P, T, side) => {
    const H = T(...S.hip[side]), [fx, fy] = P.feet[side];
    const { j, e } = ik2(H[0], H[1], fx, fy - S.ankle, S.thigh, S.shin, -1);
    return { H, K: j, A: e, toe: P.toe?.[side] ?? 0, far: side === "f", side };
  };
  return { frame, armOf, legOf };
}

export function quadRig(S) {
  const frame = (P) => {
    const [px, py] = P.pivot ?? S.pivot, c = Math.cos(P.pitch), s = Math.sin(P.pitch), mid = S.mid, half = S.half, LIFT = S.lift;
    const sy = P.sy ?? 1, st = P.stretch ?? 1, fl = P.flex ?? 0;
    const to = (bx, by) => {
      const u = clamp((bx - mid) / half, -1.2, 1.2), x = mid + (bx - mid) * st;
      let y = by - fl * 3 * (1 - u * u);
      y = py + (y - py) * sy;
      const dx = x - px, dy = y - py;
      return [px + dx * c - dy * s + P.x, py + dx * s + dy * c + P.y - LIFT];
    };
    const from = (X, Y) => {
      const dx = X - P.x - px, dy = Y - P.y + LIFT - py;
      let bx = px + dx * c + dy * s, by = py - dx * s + dy * c;
      by = py + (by - py) / sy;
      bx = mid + (bx - mid) / st;
      const u = clamp((bx - mid) / half, -1.2, 1.2);
      return [bx, by + fl * 3 * (1 - u * u)];
    };
    return { to, from };
  };
  const turnV = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const legOf = (P, T, key) => {
    const front = key[1] === "f", far = key[0] === "f", L = front ? S.fore : S.hind;
    const root = T(...L[far ? "f" : "n"]), [fx, fy] = P.feet[key], c = P.flexL?.[key] ?? 0, pc = [fx, fy - (L.pad ?? 1.1)];
    const d = turnV(...L.rest, c * L.fold), [l1, l2, l3] = L.l, wr = [pc[0] - d[0] * l3, pc[1] - d[1] * l3];
    const { j, e } = ik2(root[0], root[1], wr[0], wr[1], l1, l2, front ? 1 : -1);
    return { front, far, root, j, w: e, paw: [e[0] + d[0] * l3, e[1] + d[1] * l3], d };
  };
  return { frame, legOf };
}

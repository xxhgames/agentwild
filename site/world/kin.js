const v = new URL(import.meta.url).search;
const core = await import('./pixelfx/core/index.js');
const [WOLF, WILD, SPIDER, GARG, GREEN, CRIT, MORE, SCORP] = await Promise.all(['wolf', 'wild', 'spider', 'gargoyle', 'greenskin', 'critters', 'wilds', 'scorpion'].map(f => import(`./kit/${f}.js${v}`)));

const {ramp} = MORE;
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = core.hex, R = (...c) => c.map(C);
const pal = (base, swap) => ({...base, ...Object.fromEntries(Object.entries(swap).map(([k, x]) => [k, typeof x === 'string' && x.startsWith('#') ? (k === 'eye' || k === 'eyeHot' || k === 'glow' || k === 'rim' || k === 'nose' || k === 'noseHi' || k === 'mouth' || k === 'gum' || k === 'tongue' || k === 'hollow' || k === 'pupil' ? C(x) : ramp(x)) : x]))});

export const KIN = {
  wolf: {fx: WOLF.wolfFx, palette: pal(WOLF.PALETTES.timber, {fur: '#8a8f9c', dark: '#5e6270', pale: '#c8ccd4', leg: '#7a7f8c', eye: '#f2c94c', eyeHot: '#fff0a0', glow: '#f2c94c'}), height: 30, roar: ['howl', 2.7]},
  fox: {fx: WOLF.wolfFx, palette: pal(WOLF.PALETTES.timber, {fur: '#e8742e', dark: '#9a3e18', pale: '#f4efe0', leg: '#3a2418', tip: '#f4efe0', eye: '#2a1a10', eyeHot: '#ffcf6a', glow: '#ffb040', nose: '#1a1010'}), height: 30, roar: ['howl', 2.7]},
  hog: {fx: WILD.boarFx, palette: pal(WILD.PALETTES.boar.wild, {fur: '#a8705e', dark: '#5e3a30', skin: '#e8a8a0', tusk: '#f4efe0', eye: '#1a0e0c', glow: '#ff9a30'}), height: 28, land: true},
  polar: {fx: WILD.bearFx, palette: pal(WILD.PALETTES.bear.polar, {}), height: 38, roar: ['roar', 1.6], land: true},
  ram: {fx: WILD.ramFx, palette: pal(WILD.PALETTES.ram.snow, {}), height: 30, land: true},
  spider: {fx: SPIDER.spiderFx, palette: pal(SPIDER.PALETTES.widow, {}), height: 22},
  scorpion: {fx: SCORP.scorpionFx, palette: 'wilds', height: 24, speed: 170},
  slime: {fx: CRIT.slime.fx, palette: 'green', height: 18},
  gargoyle: {fx: GARG.gargoyleFx, palette: pal(GARG.PALETTES.granite, {skin: '#6e6684', wing: '#4a4458', horn: '#3a3446', eye: '#ff6b3d', glow: '#ff6b3d'}), height: 34, opts: {fly: false}, land: true},
  tiger: {fx: WILD.tigerFx, palette: 'wilds', height: 26, roar: ['roar', 1.8], land: true, speed: 190},
  deer: {fx: WILD.deerFx, palette: 'wilds', height: 40},
  hare: {fx: WILD.hareFx, palette: 'wilds', height: 18, speed: 170},
  beaver: {fx: WILD.beaverFx, palette: 'wilds', height: 14, speed: 110},
  chief: {fx: GREEN.orcFx, palette: GREEN.PALETTES.orc.warband, height: 56, roar: ['roar', 1.6], land: true, box: [150, 120, 70, 108]},
  ...MORE.KINDS,
};

const BOX = [130, 104, 62, 94];
export class KitBeast {
  constructor(kind) {
    const S = KIN[kind] ?? KIN.wolf, [w, h, ox, oy] = S.box ?? BOX;
    Object.assign(this, {kind, S, w, h, ox, oy, t: 0, move: null, height: S.height ?? 30, size: [w, h]});
    this.frame = core.createFrame(w, h);
    this.fx = core.createFx(S.fx, {x: ox, y: oy, seed: 1 + (kind.length % 5), palette: S.palette, state: 'idle', st: 0, travel: 0, ...(S.opts ?? {})});
    if (typeof document !== 'undefined') { this.canvas = Object.assign(document.createElement('canvas'), {width: w, height: h}); this.cx = this.canvas.getContext('2d'); this.img = this.cx.createImageData(w, h); }
    this.speed = S.speed ?? 150;
  }
  play(name, reach = 0) {
    const S = this.S, heavy = name === 'heavy';
    let parts;
    if (name === 'bite' || heavy) {
      const wind = heavy ? 0.62 : 0.3, dash = reach > 4 ? Math.max(0.12, Math.min(0.32, reach / this.speed)) : 0;
      parts = [['wind', wind, {dur: wind + dash, anim: heavy ? S.heavy : S.bite}], ...(dash ? [['dash', dash]] : []), ['strike', 0.75, {anim: heavy ? S.heavy : S.bite}]];
      this.move = {id: name, t: 0, parts, reach, hit: wind + dash + 0.09, land: heavy && !!S.land, wind, dash};
    } else if (name === 'recoil') this.move = {id: name, t: 0, parts: [['hurt', 0.6]]};
    else if (name === 'roar') { const [st, d] = S.roar ?? ['wind', 0.9]; this.move = {id: name, t: 0, parts: [[st, d, st === 'wind' ? {dur: d} : {}]]}; }
    else if (name === 'die') this.move = {id: name, t: 0, parts: [['die', 2.4]], final: true};
    else this.move = {id: name, t: 0, parts: [['idle', 0.1]]};
    this.move.end = this.move.parts.reduce((s, p) => s + p[1], 0);
    return new Promise(go => { this.move.go = go; if (this.move.hit == null) setTimeout(go, 0); });
  }
  get dying() { return !!this.move?.final; }
  update(dt) {
    this.t += dt;
    this.fx.update(dt);
    const m = this.move;
    if (!m) return;
    m.t += dt;
    if (m.hit != null && !m.landed && m.t >= m.hit) { m.landed = true; m.go?.({land: m.land}); }
    if (m.t >= m.end && !m.final) { if (!m.landed) m.go?.({}); this.move = null; }
  }
  now() {
    const m = this.move;
    if (!m) return {state: 'idle', st: this.t, o: {}, dx: 0};
    let a = 0;
    for (const [state, d, o = {}] of m.parts) {
      if (m.t < a + d || m === null) {
        const st = m.t - a;
        if (state === 'dash') return {state: 'move', st, o: {speed: m.reach / m.dash}, dx: m.reach * easeIn(st / d)};
        if (state === 'wind' && m.dash != null) return {state, st, o, dx: -1.5 * Math.min(1, st / Math.max(0.01, d))};
        if (state === 'strike' && m.reach != null) return {state, st, o, dx: m.reach * (st < 0.26 ? 1 : 1 - smooth((st - 0.26) / 0.49))};
        return {state, st, o, dx: 0};
      }
      a += d;
    }
    const [state, d, o = {}] = m.parts[m.parts.length - 1];
    return {state, st: d + (m.t - m.end), o, dx: 0};
  }
  get dx() { return this.now().dx; }
  draw(ctx, x, ground, {flip = true, white = 0, red = 0, alpha = 1, tint = null} = {}) {
    if (!this.cx) return;
    const {state, st, o, dx} = this.now(), F = this.frame;
    Object.assign(this.fx.options, {state, st, dur: o.dur ?? 0.7, anim: o.anim, speed: o.speed ?? this.S.walk ?? 40, flash: white > 0.6, flip: false, shadow: true});
    core.clearFrame(F);
    this.fx.draw(F);
    const d = this.img.data;
    core.composite(F, d, null);
    if ((white > 0 && white <= 0.6) || red > 0 || tint) {
      const [tr, tg, tb] = tint ? hx(tint) : [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (tint) { r += (tr - r) * 0.35; g += (tg - g) * 0.35; b += (tb - b) * 0.35; }
        if (white > 0 && white <= 0.6) { r += (255 - r) * white; g += (255 - g) * white; b += (255 - b) * white; }
        else if (red > 0) { const k = Math.min(0.5, red); r += (255 - r) * k; g += (32 - g) * k; b += (64 - b) * k; }
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
    }
    this.cx.putImageData(this.img, 0, 0);
    ctx.save();
    ctx.globalAlpha = alpha * (this.S.alpha ?? 1);
    ctx.imageSmoothingEnabled = false;
    const px = Math.round(x + (flip ? -dx : dx));
    if (flip) { ctx.translate(px + this.ox, 0); ctx.scale(-1, 1); ctx.drawImage(this.canvas, 0, Math.round(ground - this.oy)); }
    else ctx.drawImage(this.canvas, px - this.ox, Math.round(ground - this.oy));
    ctx.restore();
  }
}
const easeIn = u => { u = Math.max(0, Math.min(1, u)); return u * u; };
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

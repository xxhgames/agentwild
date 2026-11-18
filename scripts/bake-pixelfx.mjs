import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const VERSION = '0.3.0';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(root, 'site/world/fx');
const pal = (...c) => c;
const GOLD = pal('#1e1206', '#4a2c08', '#86520c', '#c48412', '#f0b424', '#ffe066', '#fff6c4', '#ffffff');
const EMBER = pal('#1e0804', '#4a1406', '#86260c', '#c43e12', '#ff6b3d', '#ff9a6a', '#ffd6bc', '#ffffff');
const BLOOD = pal('#14040a', '#3a0a14', '#6a101c', '#a01824', '#d42a30', '#ff5a50', '#ff9a8a', '#ffe6de');
const JADE = pal('#04140a', '#0a3418', '#11562a', '#1c8a40', '#2fc45e', '#7fe39a', '#d0f7dc', '#ffffff');
const SHEETS = {
  spark: {id: 'impacts/hit-spark', seed: 4}, crit: {id: 'impacts/crit-hit', seed: 3},
  block: {id: 'impacts/shield-block', seed: 4, point: true}, blunt: {id: 'impacts/blunt-hit', seed: 4}, zap: {id: 'lightning/zap-hit', seed: 3, point: true},
  slash: {id: 'melee/sword-slash', seed: 4, point: true}, double: {id: 'melee/double-slash', seed: 4, point: true},
  claw: {id: 'melee/claw-swipe', seed: 4, point: true}, smash: {id: 'melee/hammer-smash', seed: 4, point: true},
  feather: {id: 'holy/feather-burst', seed: 4, point: true, fps: 20, until: 1.6},
  thorns: {id: 'nature/thorns', seed: 4, feet: true, fps: 20, until: 1.6},
  chill: {id: 'ice/snowflake-burst', seed: 8, feet: true, fps: 15, until: 2.4},
  slam: {id: 'impacts/ground-slam', seed: 5, feet: true, box: 400, lift: 60, fps: 15, until: 2.2},
  stun: {id: 'status/stunned', seed: 3, point: true, center: true, loop: true, fps: 15},
  ward: {id: 'holy/divine-shield', seed: 3, point: true, center: true, loop: true, fps: 15},
  poof: {id: 'spawn/poof', seed: 21, feet: true},
  dark: {id: 'shadow/dark-explosion', seed: 6, feet: true, box: 400, lift: 120, fps: 15, until: 2.6},
  revive: {id: 'holy/resurrection', seed: 4, feet: true, box: 400, lift: 120, fps: 15, from: 1.7, until: 4.2},
  portal: {id: 'spawn/spawn-portal', seed: 6, feet: true, fps: 15, until: 2.6},
  heal: {id: 'nature/healing-bloom', seed: 4, feet: true, fps: 20, until: 2.4},
  drain: {id: 'nature/healing-bloom', seed: 4, feet: true, fps: 20, until: 2.4, opts: {palette: BLOOD}, as: 'pixelfx-healing-bloom-blood.png'},
  coins: {id: 'spawn/coin-drop', seed: 4, feet: true, fps: 15, until: 2.4},
  collect: {id: 'pickups/collect-burst', seed: 3, feet: true, opts: {palette: GOLD}},
  beam: {id: 'pickups/loot-beam', seed: 4, feet: true, loop: true, fps: 15, opts: {palette: GOLD}, as: 'pixelfx-loot-beam-gold.png'},
  beamMythic: {id: 'pickups/loot-beam', seed: 4, feet: true, loop: true, fps: 15, opts: {palette: EMBER}, as: 'pixelfx-loot-beam-ember.png'},
  beamSet: {id: 'pickups/loot-beam', seed: 4, feet: true, loop: true, fps: 15, opts: {palette: JADE}, as: 'pixelfx-loot-beam-jade.png'}
};
const BOX = 320, FAR = 600, ALPHA = 8, LEAST = 24, FADE = 0.5;

const dir = process.argv[2];
if (!dir) { console.error(`usage: node scripts/bake-pixelfx.mjs <a pixelfx checkout, version ${VERSION}>`); process.exit(1); }
const pkg = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'));
if (pkg.name !== 'pixelfx' || pkg.version !== VERSION) { console.error(`that is ${pkg.name} ${pkg.version}, not pixelfx ${VERSION}: check the effects still look right, then move VERSION`); process.exit(1); }
const files = d => readdirSync(d, {withFileTypes: true}).flatMap(e => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)])).sort();
const srcHash = createHash('sha1');
for (const f of files(resolve(dir, 'src'))) srcHash.update(f.slice(dir.length)).update(readFileSync(f));
const SRC = srcHash.digest('hex').slice(0, 12);
const at = p => import(pathToFileURL(resolve(dir, p)).href);
const {createFrame, clearFrame, createFx, composite} = await at('src/core/index.js');
const {edgeFade} = await at('tools/lib/fxlib.mjs');
const {encodePNG} = await at('tools/lib/png.mjs');

const meta = {};
mkdirSync(out, {recursive: true});
for (const [name, {id, seed, feet, point, center, loop, as, opts = {}, box: B = BOX, lift = 0, fps: rate, from = 0, until = Infinity}] of Object.entries(SHEETS)) {
  const mod = await at(`src/fx/${id}.js`), fps = rate ?? mod.meta.fps ?? 30, end = Math.min(mod.meta.duration, until), n = Math.round((end - from) * fps) + (loop ? 0 : 1);
  const c = B / 2, py = feet ? c + lift : c;
  const frame = createFrame(B, B), fx = createFx(mod, {...opts, seed, ...(feet || point ? {x: c, y: py} : {x: c, y: c + FAR, height: FAR})});
  for (let t = 0; t < from - 1e-9; t += 1 / 120) fx.update(Math.min(1 / 120, from - t));
  let frames = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) fx.update(1 / fps);
    clearFrame(frame);
    fx.draw(frame);
    edgeFade(frame);
    const f = composite(frame, new Uint8ClampedArray(B * B * 4), null), k = until < Infinity ? Math.min(1, (end - from - i / fps) / FADE) : 1;
    if (k < 1) for (let j = 3; j < f.length; j += 4) f[j] *= Math.max(0, k);
    frames.push(f);
  }
  const drawn = f => { let k = 0; for (let i = 3; i < f.length; i += 4) if (f[i] >= ALPHA) k++; return k; };
  if (!loop) frames = frames.slice(0, frames.findLastIndex(f => drawn(f) >= LEAST) + 1);
  let x0 = B, y0 = B, x1 = -1, y1 = -1;
  for (const f of frames) for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) if (f[(y * B + x) * 4 + 3] >= ALPHA) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, cols = Math.ceil(Math.sqrt((frames.length * h) / w)), rows = Math.ceil(frames.length / cols);
  const sheet = new Uint8ClampedArray(w * cols * h * rows * 4), stride = w * cols * 4;
  frames.forEach((f, i) => {
    const ox = (i % cols) * w, oy = Math.floor(i / cols) * h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = ((y0 + y) * B + x0 + x) * 4, d = (oy + y) * stride + (ox + x) * 4;
      if (f[s + 3] < ALPHA) continue;
      sheet[d] = f[s]; sheet[d + 1] = f[s + 1]; sheet[d + 2] = f[s + 2]; sheet[d + 3] = f[s + 3];
    }
  });
  const file = as ?? `pixelfx-${id.split('/')[1]}.png`;
  writeFileSync(resolve(out, file), encodePNG(w * cols, h * rows, sheet));
  meta[name] = {file, w, h, cols, rows, n: frames.length, fps, pivot: center ? [Math.round(w / 2), Math.round(h / 2)] : [c - x0, py - y0], ...(feet && {ground: 1}), ...(loop && {loop: 1})};
  console.log(`${name}: ${id} ${frames.length} frames of ${w}x${h} -> site/world/fx/${file} (${w * cols}x${h * rows})`);
}
writeFileSync(resolve(root, 'site/world/fx-sheets.js'),
  `// Generated by scripts/bake-pixelfx.mjs from pixelfx ${VERSION} (sources ${SRC}; MIT: site/world/fx/NOTICE.md); change the script, not this file.\n` +
  `// Each sheet: its PNG (site/world/fx/), a frame's size in pixels, the grid, how many frames at what rate, and its point in a\n` +
  `// frame (where a blow lands, or the ground under one on it: \`ground\`); one going round (\`loop\`) played again by its caller.\n` +
  `export const FX_SHEETS = {\n${Object.entries(meta).map(([k, {file, ...v}]) =>
    `  ${k}: {file: '${file}', ${JSON.stringify(v).slice(1, -1).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w+: )/g, ', ')}}`).join(',\n')}\n};\n`);

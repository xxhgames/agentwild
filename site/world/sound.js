const KEY = 'wild-snd';

export function makeSound({rec = false} = {}) {
  let ctx = null, out = null, noise = null, want = false, voices = 0;
  const last = new Map(), listener = {x: 0, y: 0, z: 0};
  const air = {};
  try { want = !rec && localStorage.getItem(KEY) === '1'; } catch { }

  function start() {
    if (ctx || !want) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { want = false; return; }
    ctx = new AC();
    const squash = ctx.createDynamicsCompressor();
    out = ctx.createGain(); out.gain.value = 0.42;
    out.connect(squash); squash.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    layers();
  }
  const hiss = () => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; return s; };

  function tone(type, f0, f1, dur, vol, at = 0) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
    voices++; o.onended = () => { voices--; };
  }
  function burst(kind, f0, f1, dur, vol, at = 0, q = 1) {
    const t = ctx.currentTime + at, s = hiss(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
    voices++; s.onended = () => { voices--; };
  }

  const MAKE = {
    hit: v => { burst('bandpass', 950, 500, 0.07, 0.5 * v, 0, 1.4); tone('square', 150, 70, 0.08, 0.22 * v); },
    crit: v => { burst('bandpass', 1400, 600, 0.09, 0.6 * v, 0, 1.2); tone('square', 190, 60, 0.12, 0.26 * v); tone('triangle', 1320, 1980, 0.16, 0.2 * v, 0.02); },
    block: v => { tone('square', 520, 500, 0.09, 0.14 * v); tone('square', 784, 760, 0.11, 0.1 * v); burst('highpass', 3000, 3000, 0.04, 0.25 * v); },
    claw: v => { burst('bandpass', 2600, 700, 0.1, 0.42 * v, 0, 2); },
    whoosh: v => { burst('bandpass', 500, 1700, 0.09, 0.16 * v, 0, 1.5); },
    wing: v => { burst('lowpass', 420, 110, 0.38, 0.5 * v, 0, 0.9); burst('bandpass', 260, 140, 0.3, 0.18 * v, 0.03, 1.2); },
    roar: v => { tone('sawtooth', 150, 52, 0.9, 0.2 * v); tone('sawtooth', 113, 40, 0.95, 0.14 * v, 0.04); burst('lowpass', 1100, 160, 0.9, 0.5 * v, 0.02); burst('bandpass', 2400, 900, 0.7, 0.12 * v, 0.35, 0.8); },
    arrow: v => { burst('bandpass', 1800, 3200, 0.07, 0.18 * v, 0, 3); tone('triangle', 420, 300, 0.05, 0.1 * v, 0.06); },
    chop: v => { burst('lowpass', 520, 260, 0.08, 0.6 * v); tone('triangle', 190, 95, 0.08, 0.28 * v); },
    mine: v => { tone('square', 1480, 1440, 0.05, 0.1 * v); tone('square', 2230, 2200, 0.07, 0.07 * v); burst('highpass', 2400, 2400, 0.03, 0.3 * v); },
    hammer: v => { tone('triangle', 430, 300, 0.05, 0.3 * v); burst('bandpass', 1100, 900, 0.03, 0.25 * v); },
    dig: v => { burst('lowpass', 260, 140, 0.12, 0.55 * v); },
    fall: v => { tone('square', 300, 70, 0.24, 0.2 * v); burst('lowpass', 900, 200, 0.2, 0.4 * v, 0.03); },
    boss: v => { tone('sawtooth', 110, 38, 0.6, 0.3 * v); burst('lowpass', 700, 90, 0.55, 0.6 * v, 0.02); },
    coins: v => { tone('sine', 1568, 1568, 0.09, 0.16 * v); tone('sine', 2093, 2093, 0.14, 0.16 * v, 0.07); },
    heal: v => { [660, 880, 1100].forEach((f, i) => tone('sine', f, f, 0.16, 0.1 * v, i * 0.07)); },
    loot: v => { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.2, 0.15 * v, i * 0.08)); },
    level: v => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, i === 4 ? 0.4 : 0.14, 0.09 * v, i * 0.11)); },
    portal: v => { tone('sine', 180, 720, 0.5, 0.16 * v); tone('sine', 270, 1080, 0.5, 0.08 * v, 0.05); },
    chirp: v => { const f = 2300 + Math.random() * 1300, n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone('sine', f, f * 1.25, 0.07, 0.05 * v, i * 0.11); },
    crackle: v => { burst('highpass', 1800 + Math.random() * 2500, 1500, 0.02 + Math.random() * 0.03, 0.2 * v); },
  };
  function play(name, v = 1, gap = 70) {
    if (!ctx || ctx.state !== 'running' || !MAKE[name] || v < 0.03 || voices > 22) return;
    const now = performance.now();
    if (now - (last.get(name) || 0) < gap) return;
    last.set(name, now);
    MAKE[name](Math.min(1, v));
  }
  function at(name, pos, reach = 26, gap) {
    if (!ctx || !pos) return;
    const d = Math.hypot(pos.x - listener.x, pos.z - listener.z);
    if (d < reach) play(name, Math.pow(1 - d / reach, 1.5), gap);
  }

  function layers() {
    const bed = (kind, f, q) => { const s = hiss(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(out); s.start(0, Math.random()); return {g, fl, to: 0}; };
    air.wind = bed('lowpass', 420, 0.7);
    air.water = bed('bandpass', 1300, 0.5);
    air.fire = bed('lowpass', 240, 0.8);
    const o = ctx.createOscillator(), cut = ctx.createGain(), lfo = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 4300; lfo.type = 'square'; lfo.frequency.value = 26; cut.gain.value = 0;
    lfo.connect(cut.gain); o.connect(cut); cut.connect(g); g.gain.value = 0; g.connect(out);
    o.start(); lfo.start();
    air.night = {g, to: 0};
  }
  let state = {water: 0, fire: 0, night: 0, wild: 0}, breath = 0;
  function amb(s) { state = s; }
  setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    breath += 0.5;
    const gust = 0.75 + 0.25 * Math.sin(breath * 0.31) + 0.12 * Math.sin(breath * 0.83), lap = 0.7 + 0.3 * Math.sin(breath * 1.9);
    air.wind.g.gain.setTargetAtTime((0.05 + 0.05 * state.wild) * gust, t, 0.6);
    air.wind.fl.frequency.setTargetAtTime(340 + 160 * gust, t, 0.8);
    air.water.g.gain.setTargetAtTime(0.09 * state.water * lap, t, 0.5);
    air.fire.g.gain.setTargetAtTime(0.1 * state.fire, t, 0.5);
    air.night.g.gain.setTargetAtTime(0.012 * state.night * (0.5 + 0.5 * state.wild) * (Math.sin(breath * 0.37) > -0.3 ? 1 : 0), t, 0.25);
    if (state.fire > 0.05) for (let i = 0; i < 4; i++) if (Math.random() < 0.55) setTimeout(() => play('crackle', state.fire * (0.4 + Math.random() * 0.6), 20), Math.random() * 480);
    if (state.night < 0.4 && state.wild > 0.3 && Math.random() < 0.09) play('chirp', 0.6 + Math.random() * 0.4);
  }, 500);

  const wake = () => { start(); if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); };
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, {passive: true});
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (want) ctx.resume().catch(() => {}); });

  return {
    get on() { return want; },
    set(on) {
      want = !!on && !rec;
      try { localStorage.setItem(KEY, want ? '1' : '0'); } catch { }
      if (want) wake(); else if (ctx) ctx.suspend().catch(() => {});
    },
    hear(p) { listener.x = p.x; listener.y = p.y; listener.z = p.z; },
    play, at, amb,
  };
}

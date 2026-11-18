export async function createFx3D(THREE, scene, camera, {px = 80, most = 40, far = 60} = {}) {
  const v = new URL(import.meta.url).search, {FX_SHEETS} = await import('./fx-sheets.js' + v);
  const loader = new THREE.TextureLoader(), pictures = new Map(), playing = [];
  function picture(name, then) {
    const had = pictures.get(name);
    if (had?.isTexture) return had;
    if (had) { had.push(then); return null; }
    const waiting = [then];
    pictures.set(name, waiting);
    loader.load(new URL(`./fx/${FX_SHEETS[name].file}${v}`, import.meta.url).href, tex => {
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      pictures.set(name, tex);
      for (const w of waiting) w(tex);
    }, undefined, () => pictures.delete(name));
    return null;
  }
  const frameOf = (h, i) => { const {s} = h, c = i % s.cols, r = Math.floor(i / s.cols); h.sp.material.map.offset.set(c / s.cols, 1 - (r + 1) / s.rows); };
  function start(name, base, pos, {flip = false, scale = 1, hold = 0}) {
    const s = FX_SHEETS[name], map = base.clone();
    map.repeat.set(1 / s.cols, 1 / s.rows);
    map.needsUpdate = true;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map, transparent: true, depthWrite: false}));
    const w = (s.w / px) * scale, h = (s.h / px) * scale;
    sp.scale.set(flip ? -w : w, h, 1);
    sp.center.set(flip ? 1 - s.pivot[0] / s.w : s.pivot[0] / s.w, 1 - s.pivot[1] / s.h);
    sp.position.copy(pos);
    sp.renderOrder = 6;
    scene.add(sp);
    const one = {sp, s, t0: performance.now(), until: s.loop ? performance.now() + (hold || (s.n / s.fps) * 1000) : 0, stop() { this.until = 1; }};
    frameOf(one, 0);
    playing.push(one);
    return one;
  }
  function play(name, pos, o = {}) {
    if (!FX_SHEETS[name] || playing.length >= most || camera.position.distanceTo(pos) > far) return null;
    const asked = performance.now(), at = pos.clone();
    const base = picture(name, tex => { if (performance.now() - asked < 600) start(name, tex, at, o); });
    return base ? start(name, base, at, o) : null;
  }
  const warm = names => names.forEach(n => FX_SHEETS[n] && picture(n, () => {}));
  function tick(now = performance.now()) {
    for (let k = playing.length - 1; k >= 0; k--) {
      const h = playing[k], i = Math.floor(((now - h.t0) * h.s.fps) / 1000);
      if (h.s.loop ? now >= h.until : i >= h.s.n) {
        scene.remove(h.sp);
        h.sp.material.map.dispose();
        h.sp.material.dispose();
        playing.splice(k, 1);
      } else frameOf(h, h.s.loop ? i % h.s.n : i);
    }
  }
  return {play, warm, tick};
}

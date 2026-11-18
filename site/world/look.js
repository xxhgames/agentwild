import {EffectComposer} from './vendor/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/postprocessing/RenderPass.js';
import {ShaderPass} from './vendor/postprocessing/ShaderPass.js';
import {OutputPass} from './vendor/postprocessing/OutputPass.js';
import {UnrealBloomPass} from './vendor/postprocessing/UnrealBloomPass.js';
import {GTAOPass} from './vendor/postprocessing/GTAOPass.js';

const NOISE = `
float lkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lkNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lkHash(i), lkHash(i + vec2(1.0, 0.0)), f.x), mix(lkHash(i + vec2(0.0, 1.0)), lkHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float lkFbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * lkNoise(p); p *= 2.03; a *= 0.5; } return s; }
`;

const GRADE = {
  uniforms: {tDiffuse: {value: null}, uRes: {value: null}, uTime: {value: 0}, uNight: {value: 0}, uTilt: {value: 1}, uGrain: {value: 1}},
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime, uNight, uTilt, uGrain; varying vec2 vUv;
    float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      // tilt-shift: sharp across the middle band, softly blurred towards the top and the bottom
      float band = smoothstep(0.24, 0.5, abs(vUv.y - 0.52)) * uTilt;
      vec4 c = texture2D(tDiffuse, vUv);
      if (band > 0.01) {
        vec2 px = band * 2.6 / uRes; vec3 s = c.rgb; float n = 1.0;
        for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) / 3.6; s += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * px * 3.2).rgb; n += 1.0; }
        c.rgb = s / n;
      }
      vec3 col = c.rgb;
      // split tone: highlights a touch warm, shadows a touch cool (by night, the shadows bluer)
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col += mix(vec3(-0.012, 0.0, 0.03), vec3(-0.02, 0.0, 0.05), uNight) * (1.0 - l) + vec3(0.03, 0.012, -0.022) * l;
      // a little contrast and depth of colour
      col = mix(vec3(l), col, 1.06);
      col = (col - 0.5) * 1.06 + 0.5;
      // the vignette, and a fine grain
      vec2 d = vUv - 0.5; col *= 1.0 - dot(d, d) * mix(0.55, 0.62, uNight);
      col += (rnd(vUv * uRes + fract(uTime)) - 0.5) * 0.022 * uGrain;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }`,
};

const MIST = `
  #ifdef USE_FOG
    if (uMist > 0.003) {
      float lkLow = 1.0 - smoothstep(-0.35, 1.05, vLkW.y);
      float lkDrift = lkNoise(vLkW.xz * 0.11 + vec2(uTime * 0.02, uTime * 0.013));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(uMist * lkLow * (0.45 + 0.75 * lkDrift), 0.0, 0.8));
    }
  #endif`;

export function makeLook({THREE, renderer, scene, camera, sun, small, calm}) {
  const MOON = new THREE.Color(0x8ea2ff);
  const time = {value: 0}, cloud = {value: 1}, sky = {value: new THREE.Color(0x9cbccc)}, glint = {value: 1}, mist = {value: 0};
  const wantPost = !small;
  let composer = null, ao = null, bloom = null, grade = null, w = 1, h = 1;
  if (wantPost) {
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      ao = new GTAOPass(scene, camera, 1, 1);
      ao.updateGtaoMaterial({radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12, distanceFallOff: 1});
      ao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12});
      ao.blendIntensity = 0.85;
      composer.addPass(ao);
      bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 0.92);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      grade = new ShaderPass(GRADE);
      grade.uniforms.uRes.value = new THREE.Vector2(1, 1);
      if (calm) grade.uniforms.uGrain.value = 0;
      composer.addPass(grade);
    } catch (err) { console.warn('the look: plain render', err); composer = null; }
  }
  if (!small) {
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 2;
  }

  const STEPS = [[1, false], [1.5, false], [1.5, true], [2, true]], KEY = 'wild-gfx';
  let step = 0, most = STEPS.length - 1;
  const shaded = () => (small ? STEPS[step][1] : true);
  function setStep(k, first = false) {
    step = k;
    const [ratio, shadows] = STEPS[k];
    renderer.setPixelRatio(Math.min(devicePixelRatio, ratio));
    if (!first) renderer.setSize(w, h, false);
    if (renderer.shadowMap.enabled !== shadows) {
      renderer.shadowMap.enabled = shadows;
      if (!first) scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
    }
    try { localStorage.setItem(KEY, JSON.stringify({step, most})); } catch { }
  }
  if (small) {
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.07;
    try { const kept = JSON.parse(localStorage.getItem(KEY) || 'null'); if (kept) { most = Math.min(STEPS.length - 1, Math.max(0, kept.most | 0)); step = Math.min(most, Math.max(0, kept.step | 0)); } } catch { }
    setStep(step, true);
  }
  let gT = 0, gN = 0, gSlow = 0, gGood = 0, gWait = 6000, gLast = 0;
  function governSmall(ms) {
    const dt = gLast ? ms - gLast : 16; gLast = ms;
    if (document.hidden || dt > 250) { gT = gN = gSlow = 0; return; }
    if (gWait > 0) { gWait -= dt; return; }
    gT += dt; gN++; if (dt > 24) gSlow++;
    if (gT < 4000) return;
    const share = gSlow / gN, mean = gT / gN;
    gT = gN = gSlow = 0;
    if ((share > 0.2 || mean > 26) && step > 0) { most = step - 1; setStep(step - 1); gGood = 0; gWait = 2500; }
    else if (share < 0.04 && mean < 20) { if (++gGood >= 2 && step < most) { setStep(step + 1); gGood = 0; gWait = 2500; } }
    else gGood = 0;
  }
  let blobs = null;
  const blobM = new THREE.Matrix4(), blobQ = new THREE.Quaternion(), blobS = new THREE.Vector3(), blobP = new THREE.Vector3(), BLOBS = 320;
  function feet(agents, mobs, npcs) {
    if (!small) return;
    if (shaded()) { if (blobs) blobs.visible = false; return; }
    if (!blobs) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 16;
      const x = cv.getContext('2d');
      for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
        const r = Math.hypot(px - 7.5, py - 7.5);
        if (r < 7.6) { x.fillStyle = r < 5 ? 'rgba(0,0,0,0.36)' : 'rgba(0,0,0,0.2)'; x.fillRect(px, py, 1, 1); }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false});
      blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, BLOBS);
      blobs.frustumCulled = false; blobs.renderOrder = 1;
      scene.add(blobs);
    }
    blobs.visible = true;
    let n = 0;
    const put = (g, size) => {
      if (n >= BLOBS || !g.visible) return;
      blobP.copy(g.position); blobP.y += 0.03;
      blobs.setMatrixAt(n++, blobM.compose(blobP, blobQ, blobS.set(size, 1, size)));
    };
    for (const a of agents.values()) if (a.seen && !a.riding) put(a.g, 0.78);
    for (const m of mobs.values()) put(m.g, Math.min(1.7, 0.55 + (m.top || 0.7) * 0.5) * (m.g.scale.x || 1));
    for (const k of npcs) put(k.g, 0.8);
    blobs.count = n;
    blobs.instanceMatrix.needsUpdate = true;
  }

  let slow = 0, fast = 0, level = composer ? 2 : 0, lastMs = 0;
  function govern(ms) {
    const dt = lastMs ? ms - lastMs : 16; lastMs = ms;
    if (!composer || document.hidden || dt > 250) return;
    if (dt > 28) { slow += dt; fast = 0; } else { fast += dt; if (fast > 4000) slow = 0; }
    if (slow > 2500 && level > 0) {
      level--; slow = 0;
      if (level === 1) ao.enabled = false;
      if (level === 0) { bloom.enabled = false; grade.uniforms.uTilt.value = 0; }
    }
  }

  const COUNT = small ? 70 : 180, BOX = [46, 9, 46];
  const motes = new THREE.BufferGeometry(), mp = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { mp[i * 3] = (Math.random() - 0.5) * BOX[0]; mp[i * 3 + 1] = Math.random() * BOX[1]; mp[i * 3 + 2] = (Math.random() - 0.5) * BOX[2]; seed[i] = Math.random(); }
  motes.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  motes.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const moteMat = new THREE.ShaderMaterial({
    uniforms: {uTime: time, uNight: {value: 0}, uEmber: {value: 0}, uCenter: {value: new THREE.Vector3()}, uBox: {value: new THREE.Vector3(...BOX)}, uScale: {value: 300}, uCalm: {value: calm ? 1 : 0}},
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `
      uniform float uTime, uNight, uEmber, uScale, uCalm; uniform vec3 uCenter, uBox; attribute float seed; varying float vA; varying vec3 vC;
      void main() {
        float t = uTime * (1.0 - uCalm * 0.85);
        vec3 p = position;
        // each drifts on its own slow path; embers rise; all wrapped in the box round the camera's spot
        p.x += sin(t * 0.21 + seed * 40.0) * 2.2 + t * 0.35;
        p.z += cos(t * 0.17 + seed * 23.0) * 2.2 + t * 0.15;
        p.y += sin(t * 0.5 + seed * 11.0) * 0.6 + uEmber * t * (0.6 + seed);
        p.xz = mod(p.xz - uCenter.xz + uBox.xz * 0.5, uBox.xz) - uBox.xz * 0.5 + uCenter.xz;
        p.y = mod(p.y, uBox.y) + uCenter.y - 0.4 + (1.0 - uEmber) * uNight * -2.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float blink = uNight * (0.5 + 0.5 * sin(t * (1.5 + seed * 2.0) + seed * 60.0));
        vA = mix(0.38 * (0.4 + seed), blink, max(uNight, 0.0)) * (1.0 - smoothstep(0.75, 1.0, length(p.xz - uCenter.xz) / (uBox.x * 0.5)));
        vC = uEmber > 0.5 ? vec3(1.0, 0.45, 0.15) : mix(vec3(1.0, 0.96, 0.82), vec3(0.75, 1.0, 0.35), uNight);
        gl_PointSize = max(1.5, (uEmber > 0.5 ? 0.07 : mix(0.045, 0.1, uNight)) * uScale / -mv.z);   // a size in the world, in pixels
      }`,
    fragmentShader: `
      varying float vA; varying vec3 vC;
      void main() { vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(vC * 1.6, vA * (1.0 - r * 4.0)); }`,
  });
  const motePoints = new THREE.Points(motes, moteMat);
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  function land(mat) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = time; sh.uniforms.uCloud = cloud;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLkW;\nvarying float vLkUp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLkW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvLkUp = normal.y;');
      sh.uniforms.uMist = mist;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uCloud, uMist;\nvarying vec3 vLkW;\nvarying float vLkUp;\n${NOISE}`)
        .replace('#include <fog_fragment>', `${MIST}\n#include <fog_fragment>`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          if (vLkUp > 0.6) {
            float big = lkFbm(vLkW.xz * 0.07), small = lkNoise(vLkW.xz * 1.7);
            float g = diffuseColor.g - max(diffuseColor.r, diffuseColor.b);   // how green this ground is
            diffuseColor.rgb *= 0.86 + big * 0.26 + (small - 0.5) * 0.06;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.04, 0.78), smoothstep(0.55, 0.75, big) * clamp(g * 6.0, 0.0, 1.0) * 0.6);
          }
          { // a grain of pixels, eight to a tile, as the heroes' own clothes are painted: blades in the grass, grit in the
            // earth and the rock, courses down the banks; fading out where a pixel of it is smaller than one of the screen
            vec3 gp = vLkW * 8.0;
            float fine = clamp(1.3 - max(fwidth(gp.x), fwidth(gp.z)) * 1.1, 0.0, 1.0);
            if (fine > 0.0) {
              if (vLkUp > 0.6) {
                float px = lkHash(floor(gp.xz));
                float green = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 9.0, 0.0, 1.0);
                float k = (px - 0.5) * 0.08 + green * (step(0.9, px) * 0.1 - step(px, 0.1) * 0.09);
                diffuseColor.rgb *= 1.0 + k * fine;
              } else {
                float px = lkHash(floor(vec2(gp.x + gp.z, gp.y)));
                float course = step(0.5, fract(gp.y * 0.25));
                diffuseColor.rgb *= 1.0 + ((px - 0.5) * 0.12 - course * 0.05) * fine;
              }
            }
          }
          float cl = smoothstep(0.52, 0.72, lkFbm(vLkW.xz * 0.028 + vec2(uTime * 0.012, uTime * 0.006)));
          diffuseColor.rgb *= 1.0 - cl * 0.24 * uCloud;`);
    };
    mat.customProgramCacheKey = () => 'lk-land2';
    mat.needsUpdate = true;
  }
  function water(mat) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      prev?.(sh);
      sh.uniforms.uSky = sky; sh.uniforms.uGlint = glint; sh.uniforms.uMist = mist;
      sh.vertexShader = sh.vertexShader.replace('attribute float shore;', 'attribute float shore;\nattribute float deep;\nvarying float vDeep;')
        .replace('vShore = shore;', 'vShore = shore;\nvDeep = deep;');
      const from = sh.fragmentShader.indexOf('vec2 p = vWPos.xz;'), END = 'diffuseColor.a = min(1.0, diffuseColor.a + foam * 0.35);', to = sh.fragmentShader.indexOf(END);
      if (from < 0 || to < 0) return;
      sh.fragmentShader = sh.fragmentShader.slice(0, from) + `
        vec2 p = vWPos.xz; float t = uTime * LK_PACE, d = vDeep;
        #ifdef LK_FULL
          float n1 = lkNoise(p * 0.62 + vec2(t * 0.1, t * 0.06) + lkNoise(p * 0.21 - t * 0.03) * 1.6);
        #else
          float n1 = lkNoise(p * 0.62 + vec2(t * 0.1, t * 0.06));
        #endif
        float n2 = lkNoise(p * 1.85 - vec2(t * 0.21, -t * 0.15));
        float rip = n1 * 0.62 + n2 * 0.38;
        vec3 wc = mix(vec3(0.2, 0.56, 0.6), vec3(0.075, 0.33, 0.46), smoothstep(0.0, 0.35, d));
        wc = mix(wc, vec3(0.03, 0.15, 0.27), smoothstep(0.3, 1.0, d));
        wc = mix(wc, vec3(0.36, 0.72, 0.68), vShore * 0.6);
        wc += (rip - 0.5) * mix(vec3(0.1, 0.14, 0.14), vec3(0.05, 0.09, 0.11), d);
        float alpha = mix(0.5, 0.93, smoothstep(0.0, 0.5, d + (1.0 - vShore) * 0.12));
        #ifdef LK_FULL
          float ca = lkNoise(p * 2.3 + vec2(t * 0.22, t * 0.13)), cb = lkNoise(p * 2.3 - vec2(t * 0.18, -t * 0.2) + 7.3);
          wc += vec3(0.2, 0.24, 0.2) * pow(clamp(1.0 - abs(ca - cb) * 3.2, 0.0, 1.0), 5.0) * (1.0 - smoothstep(0.0, 0.42, d)) * uGlint;
        #endif
        float lap = smoothstep(0.55, 1.0, sin(d * 26.0 + t * 1.25 + rip * 2.2)) * (1.0 - smoothstep(0.02, 0.2, d));
        float line = smoothstep(0.8, 1.0, vShore) * smoothstep(0.3, 0.8, rip + sin(t * 1.6 + p.x * 3.1 + p.y * 2.3) * 0.2) * 0.75;
        float foam = clamp(lap * (0.35 + rip * 0.9) + line, 0.0, 1.0);
        wc += vec3(0.07, 0.1, 0.1) * smoothstep(0.58, 0.82, rip) * (0.35 + 0.65 * d);   // the swells' lighter backs
        wc = mix(wc, vec3(0.92, 0.97, 0.98), foam * 0.72);
        alpha = min(1.0, alpha + foam * 0.4);
        vec2 gc = floor(p * 7.0), gf = fract(p * 7.0) - 0.5; float gh = lkHash(gc);
        wc += vec3(1.0, 0.97, 0.86) * smoothstep(0.86, 1.0, sin(t * (1.6 + gh * 2.2) + gh * 50.0)) * step(0.72, gh) * smoothstep(0.45, 0.8, rip) * step(max(abs(gf.x), abs(gf.y)), 0.26) * uGlint;
        diffuseColor.rgb = wc; diffuseColor.a = alpha;` + sh.fragmentShader.slice(to + END.length);
      sh.fragmentShader = sh.fragmentShader.replace('uniform float uTime;', `uniform float uTime, uGlint, uMist;\nuniform vec3 uSky;\nvarying float vDeep;\n${small ? '' : '#define LK_FULL\n'}#define LK_PACE ${calm ? '0.15' : '1.0'}\n${NOISE}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(normal + vec3(n1 - 0.5, 0.0, n2 - 0.5) * 0.42 * (1.0 - vShore * 0.6));`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          { float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uSky, clamp(fr * 0.75, 0.0, 0.7)); }`)
        .replace('#include <fog_fragment>', `${MIST.replace(/vLkW/g, 'vWPos')}\n#include <fog_fragment>`);
    };
    mat.customProgramCacheKey = () => 'lk-water3';
    mat.needsUpdate = true;
  }
  const self = {value: 0.3}, rim = {value: new THREE.Color(0x9cbccc)};
  function lit(mat) {
    mat.userData.lit = true;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uLkSelf = self; sh.uniforms.uLkRim = rim;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLkSelf;\nuniform vec3 uLkRim;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uLkSelf;')
        .replace('#include <opaque_fragment>', `{ float lkR = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          outgoingLight += diffuseColor.rgb * uLkRim * lkR * lkR * lkR; }\n#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'lk-lit';
    return mat;
  }
  function sway(mat, geometry, amp, instanced = true) {
    if (calm) return mat;
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox, m = mat.clone();
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = time;
      sh.uniforms.uLk = {value: new THREE.Vector3(bb.min.y, Math.max(1e-3, bb.max.y - bb.min.y), amp)};
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uLk;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float k = clamp((transformed.y - uLk.x) / uLk.y, 0.0, 1.0); k *= k;
            vec4 o = modelMatrix * ${instanced ? 'instanceMatrix * ' : ''}vec4(0.0, 0.0, 0.0, 1.0);
            float ph = uTime * 1.7 + o.x * 0.37 + o.z * 0.29, gust = 0.65 + 0.35 * sin(uTime * 0.31 + o.x * 0.05);
            transformed.x += sin(ph) * uLk.z * uLk.y * k * gust;
            transformed.z += cos(ph * 0.83) * uLk.z * 0.6 * uLk.y * k * gust; }`);
    };
    m.customProgramCacheKey = () => `lk-sway-${instanced ? 1 : 0}`;
    return m;
  }
  function farm(mat) {
    if (calm) return;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float k = clamp((transformed.y - 0.09) / 0.7, 0.0, 1.0); k *= k;
            vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float ph = uTime * 1.9 + o.x * 0.41 + o.z * 0.33;
            transformed.x += sin(ph) * 0.07 * k; transformed.z += cos(ph * 0.8) * 0.045 * k; }`);
    };
    mat.customProgramCacheKey = () => 'lk-farm';
    mat.needsUpdate = true;
  }

  return {
    get on() { return !!composer; },
    resize(width, height) {
      w = width; h = height;
      if (!composer) return;
      const pr = renderer.getPixelRatio();
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      ao.setSize(w * pr, h * pr);
      grade.uniforms.uRes.value.set(w * pr, h * pr);
    },
    hour(h) {
      const hill = (a, b, c) => Math.max(0, Math.min((h - a) / (b - a), (c - h) / (c - b)));
      mist.value = Math.max(hill(4.6, 6.4, 8.8) * 0.62, hill(17.4, 19, 20.6) * 0.34, h < 4.6 || h > 20.6 ? 0.16 : 0);
    },
    tick(ms, night, target, skyColor, ember) {
      time.value = ms / 1000;
      renderer.toneMappingExposure = 1.15 + night * 0.35;
      cloud.value = 1 - night;
      glint.value = 1 - night * 0.62;
      self.value = 0.3 + night * 0.14;
      rim.value.copy(skyColor).lerp(MOON, night).multiplyScalar(0.55 - night * 0.2);
      sky.value.copy(skyColor);
      moteMat.uniforms.uNight.value = night;
      moteMat.uniforms.uEmber.value = ember ? 1 : 0;
      moteMat.uniforms.uCenter.value.set(target.x, target.y, target.z);
      moteMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      const away = camera.position.distanceTo(target);
      if (scene.fog) { scene.fog.near = Math.max(46, away + 20); scene.fog.far = scene.fog.near + 72; }
      const reach = Math.max(16, Math.min(small ? 30 : 44, away * 0.72));
      const sc = sun.shadow.camera;
      if (Math.abs(sc.right - reach) > 0.5) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.updateProjectionMatrix(); }
      if (small) governSmall(ms);
      if (composer) {
        bloom.strength = 0.28 + night * 0.55;
        bloom.threshold = 0.92 - night * 0.22;
        grade.uniforms.uTime.value = ms / 1000;
        grade.uniforms.uNight.value = night;
        govern(ms);
      }
    },
    render() { if (composer) composer.render(); else renderer.render(scene, camera); },
    land, water, sway, farm, lit, feet,
    get step() { return {step, most}; },
  };
}

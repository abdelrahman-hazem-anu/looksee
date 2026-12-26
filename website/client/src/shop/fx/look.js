// The Looksee effect: the world is a little out of focus until you look through the glasses.
// Each frame is drawn twice. First the sharp world as the lens sees it, into a hidden picture. Then the soft world on the screen,
// with real 3D lenses on top that bend their piece of the hidden picture, the way glass does.
// With `clear`, the lenses are plain see-through glass: what is behind them stays in its place and in its own colours.
import { CanvasTexture, Color, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { clamp, ease } from '../../core/motion.js';
import { dress, LENS, lensGeometry, room } from './materials.js';
import { build } from './model.js';

const FULL = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const BLUR = /* glsl */`
  varying vec2 v; uniform sampler2D from; uniform vec2 by;
  void main() {
    float s = texture2D(from, v).r * .1964;
    s += (texture2D(from, v + by * 1.41).r + texture2D(from, v - by * 1.41).r) * .2969; s += (texture2D(from, v + by * 3.29).r + texture2D(from, v - by * 3.29).r) * .0945; s += (texture2D(from, v + by * 5.18).r + texture2D(from, v - by * 5.18).r) * .0104;
    gl_FragColor = vec4(vec3(s), 1.);
  }`;
const WORDS = /* glsl */`
  varying vec2 v; uniform sampler2D w0, w1, w2, w3; uniform float soft; uniform vec2 shift; uniform vec3 ground, word;
  void main() {
    vec2 p = v + shift; float a = soft < 1. ? mix(texture2D(w0, p).r, texture2D(w1, p).r, soft) : soft < 2. ? mix(texture2D(w1, p).r, texture2D(w2, p).r, soft - 1.) : mix(texture2D(w2, p).r, texture2D(w3, p).r, min(1., soft - 2.));
    gl_FragColor = vec4(mix(ground, word, a), 1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;   // keeps soft edges free of bands
  }`;
const GLASS_V = /* glsl */`
  attribute vec2 edge; uniform vec3 mids[2]; uniform float high, half_; varying vec3 vn, vp; varying vec2 vc, vl; varying float vt, vy;
  void main() {
    vec4 at = modelViewMatrix * vec4(position, 1.); vp = -at.xyz; vn = normalMatrix * normal; vt = edge.y; vy = position.y / high; gl_Position = projectionMatrix * at;
    vec3 mid = edge.x < 0. ? mids[1] : mids[0]; vl = (position.xy - mid.xy) / half_; vec4 c = projectionMatrix * modelViewMatrix * vec4(mid, 1.); vc = c.xy / c.w * .5 + .5;
  }`;
const GLASS = /* glsl */`
  precision highp float;
  uniform sampler2D pic; uniform vec2 size; uniform float zoom, add, fades, bend, plain, slide; uniform vec3 coat, fade, film, own; varying vec3 vn, vp; varying vec2 vc, vl; varying float vt, vy;
  float bar(float x, float a, float b) { return smoothstep(a, a + .012, x) * smoothstep(b, b - .012, x); }
  void main() {
    // The middle enlarges evenly. Close to the rim the glass is thick and bends hard, red and blue a little differently.
    vec2 at = gl_FragCoord.xy / size, d = at - vc; float t = clamp(vt, 0., 1.), t4 = t * t * t * t, k = 1. / zoom + t4 * t4 * .55 * bend, s = (.010 + .05 * t4) * bend;
    vec3 c = vec3(texture2D(pic, vc + d * k * (1. - s)).r, texture2D(pic, vc + d * k).g, texture2D(pic, vc + d * k * (1. + s)).b);
    c = c * film + own + coat * add * (1. - smoothstep(0., .16, dot(c, vec3(.2126, .7152, .0722))));
    if (fades > 0.) c *= mix(vec3(1.), fade, smoothstep(-.75, .8, vy));
    vec3 n = normalize(vn); if (!gl_FrontFacing) n = -n; vec3 e = normalize(vp), r = reflect(-e, n);
    float x = r.x * .92 + r.y * .39 + .06, f = pow(1. - max(0., dot(n, e)), 4.);
    // Two slanted windows. On a plain lens they are slim, there is always one pair of them, and they glide across while you turn it.
    float q = fract((vl.x * .92 + vl.y * .39 + slide) / 2.4 + .5) * 2.4 - 1.2, clean = bar(q, -.44, -.22) * .22 + bar(q, -.15, -.09) * .14 + (.02 + .05 * smoothstep(-.6, .8, vl.y)) * smoothstep(.05, .5, c.g);
    c = mix(c, vec3(.93, 1., .96), plain > 0. ? clean : (bar(x, -.30, -.17) * .34 + bar(x, -.135, -.105) * .22) * smoothstep(-.75, .1, r.y + r.z));
    c += vec3(.25, .62, .42) * f * (plain > 0. ? .3 : .7); c *= 1. - (plain > 0. ? .2 : .42) * smoothstep(.93, 1., t);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;
const VEIL = /* glsl */`
  varying vec2 v; uniform sampler2D pic; uniform float on, ratio;
  void main() {
    vec2 p = (v - .5) * vec2(ratio, 1.); vec3 c = texture2D(pic, v).rgb; float e = dot(p, p) / (.25 * ratio * ratio + .25);
    c *= 1. - .62 * smoothstep(.42, 1.05, e);
    gl_FragColor = vec4(c, on);
    #include <colorspace_fragment>
  }`;
const flat = (fragmentShader, uniforms, more) => new ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more });
const value = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150]];

export class Look {
  constructor(canvas, { ground = '#6deaa5', word = '#41c081', soft = 1.7, far = 94, clear = false } = {}) {
    const r = this.r = new WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' });
    r.toneMapping = NoToneMapping; r.autoClear = false; r.setClearColor(ground, 1);
    this.outside = { ground: new Color(ground), word: new Color(word) }; this.inside = { ground: new Color(LENS.violet.ground), word: new Color(LENS.violet.word) };
    this.clear = clear; this.far = far; this.cam = new PerspectiveCamera(24, 1, 2, 400); this.cam.position.z = far; this.eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new Scene(); this.scene.environment = room(r); this.t = 0; this.soft = soft; this.softNow = soft; this.veil = 0; this.lower = 1;
    const quad = this.quad = new PlaneGeometry(2, 2), lone = m => { const s = new Scene(), q = new Mesh(quad, m); q.frustumCulled = false; s.add(q); return s; };
    this.wordsM = flat(WORDS, value({ w0: null, w1: null, w2: null, w3: null, soft: 0, shift: new Vector2(), ground: new Color(), word: new Color() })); this.back = lone(this.wordsM);
    this.blurM = flat(BLUR, value({ from: null, by: new Vector2() })); this.blurs = lone(this.blurM);
    this.sharp = new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter, samples: 4, colorSpace: SRGBColorSpace });
    this.veilM = flat(VEIL, value({ pic: this.sharp.texture, on: 0, ratio: 1 }), { transparent: true }); this.veils = lone(this.veilM);
    this.glassM = new ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS, side: DoubleSide, uniforms: value({ pic: this.sharp.texture, size: new Vector2(1, 1), mids: [new Vector3(), new Vector3()], high: 20, zoom: 1.34, coat: new Color(), add: 0, fades: 0, fade: new Color(), film: new Vector3(1, 1, 1), own: new Vector3(), bend: 1, plain: 0, slide: 0, half_: 25 }) });
    this.levels = []; this.pair = new Group(); this.pair.scale.setScalar(.1); this.scene.add(this.pair);
  }

  /** Puts a pair of glasses in the scene. The same shape in another colour keeps its points. */
  wear(model, look) {
    const key = JSON.stringify({ ...model, looks: 0 }), lens = LENS[look.lens] || LENS.clear; if (this.key !== key) { this.parts = build(model); this.key = key; }
    this.strip(); this.frameOf = dress(this.parts, look); const glass = new Mesh(lensGeometry(this.parts), this.glassM); glass.layers.set(1); glass.renderOrder = 1; glass.frustumCulled = false; this.glass = glass; this.pair.add(this.frameOf, glass);
    const u = this.glassM.uniforms, [a, b = a] = this.parts.middles; u.mids.value = [new Vector3(...a), new Vector3(...b)]; u.high.value = this.parts.high / 2; u.coat.value.set(lens.coat); u.add.value = lens.add; u.fades.value = lens.fade ? 1 : 0; if (lens.fade) u.fade.value.set(lens.fade);
    this.inside = { ground: new Color(lens.ground), word: new Color(lens.word) }; this.dirty = true;
    if (this.clear) { u.film.value.fromArray(lens.film); u.own.value.fromArray(lens.own || [0, 0, 0]); u.add.value = 0; u.zoom.value = 1; u.bend.value = .12; u.plain.value = 1; u.half_.value = this.parts.model.a / 2; this.inside = this.outside; }
  }
  strip() { for (const o of [...this.pair.children]) { this.pair.remove(o); o.traverse(x => { x.geometry?.dispose(); if (x !== this.glass) x.material?.dispose(); }); } }

  /** The giant words. `rows` are set edge to edge inside `box` (x, y, wide, high in page pixels), each with its own width of the typeface.
   *  `small` are the words of the small print, which only the lens can read: the soft copies are made before it is written. */
  async words(rows, box, small) {
    const ticket = this.ticket = {}; await document.fonts.load('900 100px Anybody', rows.join('')).catch(() => {}); if (this.gone || this.ticket !== ticket || !this.w) return;
    const k = Math.min(1.5, 2048 / this.w, this.ratio || 1), c = document.createElement('canvas'); c.width = Math.round(this.w * k); c.height = Math.round(this.h * k); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    const gap = box.gap ?? box.h * .045, tall = (box.h - gap * (rows.length - 1)) / rows.length, set = (stretch, size) => { g.font = `900 ${size}px Anybody, Outfit, sans-serif`; if ('fontStretch' in g) g.fontStretch = stretch; };
    rows.forEach((text, i) => {
      let best = null; for (const [name] of WIDTHS) { set(name, 200); const m = g.measureText(text), cap = g.measureText('H').actualBoundingBoxAscent, wide = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / cap * tall, off = Math.abs(Math.log(box.w / wide)); if (!best || off < best.off) best = { name, off, size: 200 / cap * tall, left: m.actualBoundingBoxLeft / cap * tall, wide }; }
      set(best.name, best.size); const sx = box.w / best.wide; g.setTransform(k * sx, 0, 0, k, k * (box.x + best.left * sx), k * (box.y + i * (tall + gap) + tall)); g.fillText(text, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    });
    for (const x of this.levels) x.dispose(); const first = new CanvasTexture(c); first.generateMipmaps = true; first.minFilter = LinearMipmapLinearFilter; this.levels = [first];
    // Three softer copies, each half the size of the one before.
    let from = first; for (let n = 1; n <= 3; n++) {
      const w = Math.max(8, Math.round(c.width / 2 ** n)), h = Math.max(8, Math.round(c.height / 2 ** n)), make = () => new WebGLRenderTarget(w, h, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }), a = make(), b = make(), u = this.blurM.uniforms, go = (src, to, x, y) => { u.from.value = src; u.by.value.set(x / w, y / h); this.r.setRenderTarget(to); this.r.render(this.blurs, this.eye); };
      go(from, a, 1.25, 0); go(a.texture, b, 0, 1.25); go(b.texture, a, 1, 0); go(a.texture, b, 0, 1); a.dispose(); this.levels.push(b); from = b.texture;
    }
    if (small?.length) {
      const size = clamp(this.w * .0135, 14, 21), step = size * 3.05; g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.font = `600 ${size * k}px Outfit, sans-serif`; if ('fontStretch' in g) g.fontStretch = 'normal'; g.textBaseline = 'middle';
      for (let y = box.y + step * .5, row = 0; y < box.y + box.h; y += step, row++) for (let x = box.x - (row % 3) * size * 2.3, n = row * 5; x < this.w; n++) { const t = small[n % small.length]; g.fillText(t, x * k, y * k); x += g.measureText(t).width / k + size * 1.9; }
      first.needsUpdate = true;
    }
    this.r.setRenderTarget(null); const u = this.wordsM.uniforms; u.w0.value = first; [u.w1.value, u.w2.value, u.w3.value] = this.levels.slice(1).map(x => x.texture); this.ready = true; this.dirty = true;
  }

  /** `scale` is how many page pixels one centimetre takes at the middle of the scene. */
  view(w, h, ratio, scale) {
    this.w = w; this.h = h; this.ratio = Math.min(ratio, w < 700 ? 1.75 : 1.4) * this.lower; this.scale = scale; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); const s = this.r.getDrawingBufferSize(new Vector2()); this.sharp.setSize(s.x, s.y); this.glassM.uniforms.size.value.copy(s);
    this.cam.fov = 2 * Math.atan(h / (2 * this.far * scale)) * 180 / Math.PI; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.veilM.uniforms.ratio.value = w / h; this.dirty = true;
  }
  /** A page point in centimetres, on a sheet `z` in front of the middle. */
  spot(x, y, z = 0) { const k = (this.far - z) / this.far / this.scale; return [(x - this.w / 2) * k, (this.h / 2 - y) * k]; }

  /** The piece of the screen the lenses cover: only that much of the hidden picture has to be drawn. */
  window() {
    const g = this.glass; g.geometry.boundingBox || g.geometry.computeBoundingBox(); const { min, max } = g.geometry.boundingBox, p = this.corner ||= new Vector3(); let x0 = 1, x1 = -1, y0 = 1, y1 = -1; this.pair.updateWorldMatrix(true, false);
    for (let i = 0; i < 8; i++) { p.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(this.pair.matrixWorld); if (p.z > this.far - 3) return null; p.project(this.cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const W = this.sharp.width, H = this.sharp.height, px = x => clamp(x * .5 + .5, 0, 1), a = Math.floor(px(x0 - .03) * W), b = Math.floor(px(y0 - .03) * H); return [a, b, Math.ceil(px(x1 + .03) * W) - a, Math.ceil(px(y1 + .03) * H) - b];
  }
  /** A wall without words. */
  plain() { const t = this.blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1), u = this.wordsM.uniforms; t.needsUpdate = true; for (const k of ['w0', 'w1', 'w2', 'w3']) u[k].value = t; this.ready = true; }
  paint(soft, { ground, word }) { const u = this.wordsM.uniforms; u.soft.value = soft; u.ground.value.copy(ground); u.word.value.copy(word); this.r.clear(); this.r.render(this.back, this.eye); this.r.render(this.scene, this.cam); }
  draw() {
    if (!this.ready || !this.glass) return; if (this.clear) { this.pair.updateWorldMatrix(true, false); const m = this.pair.matrixWorld.elements; this.glassM.uniforms.slide.value = (Math.atan2(m[8], m[10]) - (this.glint || 0)) * 4.07; }
    const { r, cam, sharp } = this, area = this.veil > 0 || !this.pair.visible ? null : this.window(), all = this.veil > 0;
    if (all || (area && area[2] > 0 && area[3] > 0)) { cam.layers.set(0); sharp.scissorTest = !all; if (!all) sharp.scissor.set(...area); r.setRenderTarget(sharp); this.paint(0, this.inside); }
    r.setRenderTarget(null); if (this.veil < 1) { cam.layers.set(0); cam.layers.enable(1); this.paint(this.softNow, this.outside); } else r.clear();
    if (all) { this.veilM.uniforms.on.value = this.veil; r.render(this.veils, this.eye); }
  }
  /** Slow graphics chip? Draw fewer pixels instead of fewer frames. Returns true when the size has to be set again. */
  pace(dt) {
    if ((this.seen = (this.seen || 0) + 1) < 40 || this.best || this.lower <= .6) return false; this.slow = ease(this.slow ?? dt, dt, 2, dt); if (this.slow < 1 / 40) { this.late = 0; return false; } if ((this.late = (this.late || 0) + dt) < 1.4) return false;
    if (this.was && this.slow > this.was * .9) { this.best = true; this.lower = Math.min(1, this.lower + .2); } else { this.was = this.slow; this.lower = Math.max(.6, this.lower - .2); } this.late = 0; this.seen = 0; this.slow = undefined; return true;
  }
  dispose() {
    this.gone = true; this.ticket = null; this.strip(); for (const x of this.levels) x.dispose(); this.blank?.dispose(); this.scene.environment.dispose(); this.scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.sharp.dispose(); this.quad.dispose(); for (const m of [this.wordsM, this.blurM, this.veilM, this.glassM]) m.dispose(); this.r.dispose(); this.r.forceContextLoss();
  }
}

// The try-on. Either our head wears the pair, or your own photo does. The lenses are clear glass. A photo never leaves this page: it is only drawn.
import { Group, LinearFilter, Mesh, MeshBasicMaterial, Scene, ShaderMaterial, SRGBColorSpace, Texture, Vector2, WebGLRenderTarget } from 'three';
import { clamp, ease } from '../../core/motion.js';
import { Look } from './look.js';
import { headSkin, loadHead, rest, room } from './materials.js';

const FULL = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const PHOTO = /* glsl */`
  varying vec2 v; uniform sampler2D pic, shade; uniform vec2 slip; uniform float dark;
  void main() {
    vec3 c = texture2D(pic, v).rgb; float s = texture2D(shade, v + slip).r;   // the frame throws a soft shadow on the skin below it
    gl_FragColor = vec4(c * (1. - dark * s * vec3(.86, 1., 1.)), 1.);
    #include <colorspace_fragment>
  }`;
const SOFTEN = /* glsl */`
  varying vec2 v; uniform sampler2D from; uniform vec2 by;
  void main() { float s = texture2D(from, v).r * .1964; s += (texture2D(from, v + by * 1.41).r + texture2D(from, v - by * 1.41).r) * .2969; s += (texture2D(from, v + by * 3.29).r + texture2D(from, v - by * 3.29).r) * .0945; s += (texture2D(from, v + by * 5.18).r + texture2D(from, v - by * 5.18).r) * .0104; gl_FragColor = vec4(vec3(s), 1.); }`;
// The scanned head: its pupils are 6 cm apart and 9.15 cm in front of its middle. Above the ears it is 146 mm wide.
const EYES = 6, EYE = 9.15, HALF = 73;

export class Mirror extends Look {
  constructor(canvas, still = false) {
    super(canvas, { soft: 1.9, clear: true }); this.still = still; this.glint = -.36; this.mode = 'head'; this.body = new Group(); this.scene.add(this.body); this.body.add(this.pair); this.yaw = -.36; this.goYaw = -.36; this.tip = .02; this.goTip = .02; this.big = 1;
    const flat = (fragmentShader, u) => new ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false }), lone = m => { const s = new Scene(), q = new Mesh(this.quad, m); q.frustumCulled = false; s.add(q); return s; }, target = () => new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter });
    this.shade = [target(), target()]; this.photoM = flat(PHOTO, { pic: null, shade: this.shade[0].texture, slip: new Vector2(), dark: .5 }); this.photoS = lone(this.photoM); this.softM = flat(SOFTEN, { from: null, by: new Vector2() }); this.softS = lone(this.softM);
    this.white = new MeshBasicMaterial({ color: '#ffffff', side: 2 }); this.ghost = new MeshBasicMaterial({ colorWrite: false }); this.studio = this.scene.environment;
  }
  async open(model, look, name) { const head = await loadHead(); if (this.gone) return false; this.map = head.nose; this.skin = headSkin('#55525c', '#2b292f'); this.head = new Mesh(head.geometry, this.skin); this.body.add(this.head); this.put(model, look, name); return true; }
  put(model, look, name = this.name) { this.model = model; this.look = look; this.name = name; const k = this.mode === 'photo' ? this.pose.pd / 10 / EYES : 1; this.wear({ ...model, out: Math.max(5, HALF * k - (model.wide || 136) / 2 + 2.2) }, look); this.deep = rest(this.parts, this.map, .25); }

  /** `source` is a canvas with the photo. Null goes back to the black head. */
  photo(source) {
    this.photoM.uniforms.pic.value?.dispose(); this.photoM.uniforms.pic.value = null; this.mode = source ? 'photo' : 'head';
    if (source) { const t = new Texture(source); t.colorSpace = SRGBColorSpace; t.generateMipmaps = false; t.minFilter = LinearFilter; t.needsUpdate = true; this.photoM.uniforms.pic.value = t; this.white2 ||= room(this.r, true); }
    this.scene.environment = source ? this.white2 : this.studio; this.head.material = source ? this.ghost : this.skin; this.head.renderOrder = source ? -1 : 0; this.scene.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.needsUpdate = true; });
  }
  /** Both pupils in page pixels, and how the head is held. */
  stand(pose) { this.pose = pose; }

  resize(w, h, ratio) {
    if (this.mode === 'photo') { this.place(w, h, ratio); this.ready = true; return; }
    const scale = Math.min(h / 27, w / 21); this.view(w, h, ratio, scale); this.floor = this.spot(w / 2, h - scale * 13.2); const n = 3, side = w * .04;
    return this.words(Array(n).fill(this.name.toUpperCase()), { x: side, y: h * .04, w: w - side * 2, h: h * .92, gap: h * .03 });
  }
  place(w = this.w, h = this.h, ratio = this.ratio) {
    const { a, b, pd, yaw = 0, tip = 0, drop = 0 } = this.pose, dx = b[0] - a[0], dy = b[1] - a[1], apart = Math.max(8, Math.hypot(dx, dy)), scale = apart / (pd / 10 * Math.cos(yaw));
    this.view(w, h, ratio, scale); const [x, y] = this.spot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); this.body.position.set(x, y, 0); this.body.rotation.set(tip, yaw, -Math.atan2(dy, dx), 'ZYX'); const big = pd / 10 / EYES; this.head.scale.setScalar(big); this.head.position.set(.12 * big, -.15 * big, -EYE * big); this.pair.position.set(0, -.25 - drop, this.deep - EYE + .1); this.pair.rotation.set(0, 0, 0); this.pair.scale.setScalar(.1);
    const s = this.r.getDrawingBufferSize(new Vector2()), k = .5; for (const t of this.shade) t.setSize(Math.max(8, Math.round(s.x * k)), Math.max(8, Math.round(s.y * k)));
  }
  drag(dx, dy) { this.goYaw = clamp(this.goYaw + dx * .008, -1.35, 1.35); this.goTip = clamp(this.goTip + dy * .005, -.4, .5); }

  paint(soft, world) { if (this.mode !== 'photo') { super.paint(soft, world); return; } this.r.clear(); this.r.render(this.photoS, this.eye); this.r.clearDepth(); this.r.render(this.scene, this.cam); }
  /** The shadow of the frame: drawn white on black, made soft, and laid over the photo a little lower. */
  shadow() {
    const { r, cam, shade: [a, b] } = this, before = this.scene.environment, u = this.softM.uniforms, wide = this.scale * .16 * this.r.getPixelRatio() * .5; r.setClearColor(0x000000, 1); cam.layers.set(0); this.head.visible = false; this.scene.overrideMaterial = this.white; r.setRenderTarget(a); r.clear(); r.render(this.scene, cam); this.scene.overrideMaterial = null; this.head.visible = true; this.scene.environment = before;
    for (const k of [1, .55]) { u.from.value = a.texture; u.by.value.set(wide * k / a.width, 0); r.setRenderTarget(b); r.render(this.softS, this.eye); u.from.value = b.texture; u.by.value.set(0, wide * k / a.height); r.setRenderTarget(a); r.render(this.softS, this.eye); }
    r.setRenderTarget(null); r.setClearColor(this.outside.ground, 1); this.photoM.uniforms.slip.value.set(0, this.scale * .42 / this.h);
  }
  frame(dt) {
    this.t += dt;
    if (this.mode === 'photo') { this.place(); this.shadow(); this.draw(); return; }
    // It stands still, and only turns while you turn it.
    const off = Math.abs(this.goYaw - this.yaw) + Math.abs(this.goTip - this.tip); if (off < 1e-4 && !this.dirty) return; const k = this.still || off < 1e-3 ? 1e3 : 7; this.yaw = ease(this.yaw, this.goYaw, k, dt); this.tip = ease(this.tip, this.goTip, k, dt); this.dirty = false;
    this.body.position.set(this.floor[0], this.floor[1], 0); this.body.rotation.set(this.tip, this.yaw, 0, 'YXZ'); this.head.scale.setScalar(1); this.head.position.set(0, 0, 0); this.pair.position.set(0, -.25, this.deep); this.pair.rotation.set(0, 0, 0); this.pair.scale.setScalar(.1); this.draw();
  }
  /** The picture you see, in the size of the photo. */
  async picture(w, h) {
    const old = [this.w, this.h, this.ratio, this.lower], pose = this.pose, k = w / this.w; this.lower = 1; if (this.mode === 'photo') { this.pose = { ...pose, a: pose.a.map(v => v * k), b: pose.b.map(v => v * k) }; this.place(w, h, 1); } else await this.resize(w, h, 1);
    this.frame(0); const blob = await new Promise(done => this.r.domElement.toBlob(done, 'image/jpeg', .92)); this.pose = pose; this.lower = old[3]; if (this.mode === 'photo') this.place(old[0], old[1], old[2]); else await this.resize(old[0], old[1], old[2]); this.frame(0); return blob;
  }
  dispose() { this.photoM.uniforms.pic.value?.dispose(); this.white2?.dispose(); this.scene.environment = this.studio; for (const x of [...this.shade, this.photoM, this.softM, this.white, this.ghost]) x.dispose(); super.dispose(); }
}

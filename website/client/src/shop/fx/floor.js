// The soft shadow of a pair on the paper it stands on. A small camera lies on the paper and looks up: whatever is close above it is dark.
import { DoubleSide, Group, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, WebGLRenderTarget } from 'three';

const SIZE = 30, PIXELS = 320, HIGH = 6.5;                      // centimetres of paper, and how high above it something still throws a shadow
export class Floor extends Group {
  constructor(look) {
    super(); const make = () => new WebGLRenderTarget(PIXELS, PIXELS, { minFilter: LinearFilter, magFilter: LinearFilter }); this.look = look; this.pics = [make(), make()];
    this.near = new ShaderMaterial({ side: DoubleSide, vertexShader: 'varying float h; void main() { vec4 at = modelViewMatrix * vec4(position, 1.); h = -at.z; gl_Position = projectionMatrix * at; }', fragmentShader: `varying float h; void main() { float k = clamp(1. - h / ${HIGH.toFixed(1)}, 0., 1.); gl_FragColor = vec4(vec3(.12 + .88 * k * k * k), 1.); }` });
    this.sheet = new Mesh(new PlaneGeometry(SIZE, SIZE), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { pic: { value: this.pics[0].texture } }, vertexShader: 'varying vec2 v; void main() { v = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D pic; void main() { gl_FragColor = vec4(.008, .085, .038, texture2D(pic, v).r * .62);\n#include <colorspace_fragment>\n}` }));
    this.sheet.rotation.x = -Math.PI / 2; this.sheet.renderOrder = -1; this.up = new OrthographicCamera(-SIZE / 2, SIZE / 2, SIZE / 2, -SIZE / 2, 0, 12); this.up.rotation.x = Math.PI / 2; this.add(this.sheet, this.up);
  }
  /** `dark` is true for sunglasses: their lenses throw a shadow too. */
  draw(dark) {
    const { r, scene, blurM, blurs, eye, wordsM } = this.look, [a, b] = this.pics, u = blurM.uniforms; this.up.layers.set(0); if (dark) this.up.layers.enable(1); this.sheet.visible = false; scene.overrideMaterial = this.near;
    r.setClearColor(0x000000, 1); r.setRenderTarget(a); r.clear(); r.render(scene, this.up); scene.overrideMaterial = null; this.sheet.visible = true;
    for (const k of [1.5, .8]) { u.from.value = a.texture; u.by.value.set(k / PIXELS, 0); r.setRenderTarget(b); r.render(blurs, eye); u.from.value = b.texture; u.by.value.set(0, k / PIXELS); r.setRenderTarget(a); r.render(blurs, eye); }
    r.setRenderTarget(null); r.setClearColor(wordsM.uniforms.ground.value, 1);
  }
  dispose() { for (const x of [...this.pics, this.near]) x.dispose(); }
}

// The front page scene: a black head in front of giant soft words, wearing a pair that you can take off its nose and look through.
import { Group, Mesh, Vector3 } from 'three';
import { clamp, ease, mix, smooth } from '../../core/motion.js';
import { Look } from './look.js';
import { headSkin, loadHead, rest } from './materials.js';

const DROP = .25, AIR = 36;                                    // how far below the eyes a pair sits, and how close to you it flies (cm)
export class Front extends Look {
  constructor(canvas, still = false) {
    super(canvas, { soft: 1.9 }); this.still = still; this.lift = 0; this.worn = 0; this.on = false; this.idle = 0; this.yaw = 0; this.nod = 0; this.air = new Vector3(); this.speed = new Vector3(); this.nose = new Vector3(); this.body = new Group(); this.scene.add(this.body);
  }
  async open(model, look) {
    const [head] = await Promise.all([loadHead(), document.fonts.load('900 100px Anybody', 'GOOD').catch(() => {})]); if (this.gone) return false;
    this.skin = headSkin(); this.map = head.nose; this.body.add(new Mesh(head.geometry, this.skin)); this.put(model, look); return true;
  }
  put(model, look) { this.wear({ ...model, out: Math.max(5, 73 - (model.wide || 136) / 2 + 2.2) }, look); this.deep = rest(this.parts, this.map, DROP); }
  /** `floor` is the height of the black panel at the bottom, `top` the space the bar needs. */
  resize(w, h, ratio, floor, top) {
    // On a phone the words stand above a smaller head. On a wide screen the head stands in front of them.
    const tall = this.tall = w / h < .85, free = h - floor + 24, scale = tall ? Math.min((free - top) * .76 / 30.5, w / 22) : Math.min((free - top * .55) / 30.5, w / 19.5); this.floor = floor; this.free = free; this.top = top; this.view(w, h, ratio, scale);
    // The shoulders sink into the panel, whatever the shape of the window.
    const x = tall ? w * .5 : w * .67; this.at = this.spot(x, free - scale * 17.4); this.body.position.set(this.at[0], this.at[1], 0); this.x = x;
    const side = tall ? 14 : clamp(w * .028, 24, 60), high = tall ? Math.min((free - top) * .44, w * .56) : free - 24 - top - h * .035; return this.words(['GOOD', 'LOOKING'], { x: side, y: top + (tall ? 10 : h * .012), w: w - 2 * side, h: high }, this.names);
  }
  /** Where the pair wanders on its own when nobody holds it. */
  tour() { const a = (this.idle - 2.4) * .62, w = this.w, h = this.free; return this.tall ? [w * (.5 + .09 * Math.sin(a * 1.15 - 1.2)), this.top + (h - this.top) * (.27 - .1 * Math.cos(a * .8))] : [w * (.27 + .185 * Math.sin(a - .4)), h * (.52 + .21 * Math.cos(a * .72 + .5))]; }
  /** Moves everything one step and draws it. */
  frame(dt) {
    this.t += dt; const t = this.t, held = this.pointer; this.idle = held || this.on ? 0 : this.idle + dt;
    const away = !this.still && !this.on && this.idle > 2.4 && this.idle % 13.5 > 2.4 && this.idle % 13.5 < 11.6, goal = held || (away ? this.tour() : null), up = !!goal || this.on;
    if (this.still) { this.lift = 0; this.worn = this.on ? 1 : 0; } else {
      this.lift = clamp(this.lift + (up ? dt / .85 : -dt / .95)); this.worn = clamp(this.worn + (this.on ? dt / 1.25 : -dt / 1.05));
    }
    // The head turns a little towards the pair.
    const base = this.tall ? -.3 : -.46, look = this.lift > .02 && !this.on ? clamp((this.air.x - this.at[0]) * .018, -.5, .42) : 0, tip = this.lift > .02 && !this.on ? clamp((this.at[1] - this.air.y) * .014, -.24, .24) : 0;
    this.yaw = this.still ? base : ease(this.yaw || base, base * (1 - this.lift * .6) + look + Math.sin(t * .36) * .07, 2.4, dt); this.nod = this.still ? .02 : ease(this.nod, tip + Math.sin(t * .5) * .018, 2.4, dt); this.body.rotation.set(this.nod, this.yaw, 0, 'YXZ'); this.body.updateMatrixWorld();
    const nose = this.nose.set(0, -DROP, this.deep).applyMatrix4(this.body.matrixWorld), lift = this.lift, out = 1 - (1 - lift) ** 3, side = smooth(.16, 1, lift);
    if (goal) { const [x, y] = this.spot(goal[0], goal[1], AIR); if (this.lift < .06 && !this.flying) { this.air.set(nose.x, nose.y, 0); this.flying = true; } const px = this.air.x, py = this.air.y, k = held ? 11 : 3.2; this.air.x = ease(px, x, k, dt); this.air.y = ease(py, y, k, dt); this.speed.x = ease(this.speed.x, (this.air.x - px) / Math.max(dt, .004), 9, dt); this.speed.y = ease(this.speed.y, (this.air.y - py) / Math.max(dt, .004), 9, dt); }
    else { this.speed.multiplyScalar(Math.exp(-6 * dt)); if (this.on) { this.air.x = ease(this.air.x, 0, 4, dt); this.air.y = ease(this.air.y, 0, 4, dt); } if (lift === 0) this.flying = false; }
    const p = this.pair, wear = this.worn * this.worn * (3 - 2 * this.worn), bob = Math.sin(t * 1.3) * .12 * lift;
    p.position.set(mix(mix(nose.x, this.air.x, side), 0, wear), mix(mix(nose.y, this.air.y + bob, side), 0, wear), mix(mix(nose.z, AIR, out), this.far + 6, wear * wear));
    p.rotation.set(mix(this.nod, clamp(-this.speed.y * .008, -.4, .4), side), mix(this.yaw, clamp(this.speed.x * .009, -.5, .5) + Math.sin(t * .8) * .04, side), clamp(-this.speed.x * .0035, -.22, .22) * side * (1 - wear), 'YXZ');
    this.veil = this.still ? this.worn : smooth(.66, .96, this.worn); p.visible = p.position.z < this.far - 4 && !(this.still && this.on);
    this.wordsM.uniforms.shift.value.set((this.yaw - base) * .006, this.nod * .006); this.draw();
  }
}

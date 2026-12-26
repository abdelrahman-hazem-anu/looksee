// The product viewer: one pair on a sheet of mint paper, as in its photos. It stands still, and it only turns when you turn it.
import { Group } from 'three';
import { clamp, ease } from '../../core/motion.js';
import { Floor } from './floor.js';
import { Look } from './look.js';

// The camera of the half turned photo: its two angles, how far away it stood, and the height it looks at (all in centimetres).
const TURN = Math.PI * 2, YAW = -.593, TIP = .283, FAR = 79.6, MID = 2.3, HALF = 6.1;
export class Table extends Look {
  constructor(canvas, still = false) {
    super(canvas, { clear: true, far: FAR }); this.still = still; this.yaw = this.goYaw = YAW; this.tip = this.goTip = TIP; this.big = this.goBig = 1; this.size = this.goSize = 1; this.speed = 0;
    this.table = new Group(); this.turn = new Group(); this.floor = new Floor(this); this.turn.add(this.pair); this.table.add(this.turn, this.floor); this.scene.add(this.table); this.plain();
  }
  put(model, look) { this.model = model; this.look = look; this.wear(model, look); this.stand(); }
  /** Puts the pair on the paper: the lower rims in front, the tips of the arms behind. */
  stand() {
    const all = [this.parts.body.p, this.parts.metal.p]; let end = 0, low = 1e9; for (const p of all) for (let i = 2; i < p.length; i += 3) end = Math.min(end, p[i]);
    let f = [1e9, 0], b = [1e9, 0]; for (const p of all) for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], z = p[i + 2]; if (z > -12 && y < f[0]) f = [y, z]; if (z < end + 30 && y < b[0]) b = [y, z]; }
    const lean = Math.atan((b[0] - f[0]) / (b[1] - f[1])), s = Math.sin(lean), c = Math.cos(lean); for (const p of all) for (let i = 0; i < p.length; i += 3) low = Math.min(low, p[i + 1] * c - p[i + 2] * s);
    this.pair.rotation.x = lean; this.pair.position.set(0, -low / 10, HALF);         // it turns around its middle, not around its front
  }
  /** Every pair has the same scale, and the widest one fits at its widest angle. The photo that stands in for it (.stage-photo) has its size from the same two numbers. */
  resize(w, h, ratio) { this.view(w, h, ratio, Math.min(w * .0435, h * .088)); }
  grab() { this.held = true; this.speed = 0; }
  drag(dx, dy) { this.goYaw += dx * .0085; this.goTip = clamp(this.goTip + dy * .006, .02, 1.1); this.speed = dx * .0085; }
  drop() { this.held = false; if (!this.still) this.goYaw += clamp(this.speed * 9, -1.4, 1.4); }
  zoom(k) { this.goBig = clamp(this.goBig * k, .7, 2.4); }
  /** Turns to a fixed view the short way round. */
  face(yaw, tip) { this.goYaw = yaw + Math.round((this.goYaw - yaw) / TURN) * TURN; this.goTip = tip; }
  frame(dt) {
    const off = Math.abs(this.goYaw - this.yaw) + Math.abs(this.goTip - this.tip) + Math.abs(this.goBig - this.big) + Math.abs(this.goSize - this.size); if (off < 1e-4 && !this.dirty) return;   // nothing moves: the picture stays as it is
    const k = this.still || off < 1e-3 ? 1e3 : 9; this.yaw = ease(this.yaw, this.goYaw, k, dt); this.tip = ease(this.tip, this.goTip, k, dt); this.big = ease(this.big, this.goBig, k, dt); this.size = ease(this.size, this.goSize, k, dt);
    const s = this.big * this.size, mid = MID * s; this.turn.rotation.y = this.yaw; this.table.rotation.x = this.tip; this.table.scale.setScalar(s); this.table.position.set(0, -mid * Math.cos(this.tip), -mid * Math.sin(this.tip));
    this.table.updateMatrixWorld(true); this.floor.draw(!['clear', 'mint'].includes(this.look.lens)); this.draw(); this.dirty = false;
  }
  dispose() { this.floor.dispose(); super.dispose(); }
}

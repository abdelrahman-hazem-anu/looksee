// Finds the middle of an iris close to a point. The rim of an iris is a ring of known size, dark inside and light outside,
// so every edge pixel votes for the spot one radius behind it. The corner of an eye gets votes from one side only: an iris needs both.
// Runs on the visitor's own device.
const SIZE = 8, WIDE = 57, HIGH = 45;                            // the patch: an iris is 8 px in radius there

/** `g` holds the brightness (0 to 255) of a WIDE x HIGH patch. Returns how far the iris lies from the middle, in radii, and how sure that is. */
export function iris(g) {
  const w = WIDE, h = HIGH, soft = new Float32Array(w * h), left = new Float32Array(w * h), right = new Float32Array(w * h); let low = 255, high = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += g[(y + j) * w + x + i] * (2 - Math.abs(i)) * (2 - Math.abs(j)); s /= 16; soft[y * w + x] = s; low = Math.min(low, s); high = Math.max(high, s); }
  const span = Math.max(12, high - low);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const p = y * w + x, gx = soft[p + 1] - soft[p - 1], gy = soft[p + w] - soft[p - w], m = Math.hypot(gx, gy) / span; if (m < .06) continue;
    const ux = gx / span / m, uy = gy / span / m, weight = Math.min(.3, m) * (.12 + .88 * ux * ux), votes = ux < 0 ? left : right;   // lids and lashes run flat: the sides of the ring count most
    for (let r = SIZE * .78; r <= SIZE * 1.24; r += SIZE * .115) { const i = Math.round(x - ux * r), j = Math.round(y - uy * r); if (i > 0 && j > 0 && i < w - 1 && j < h - 1) votes[j * w + i] += weight; }
  }
  const cx = w >> 1, cy = h >> 1, reach = SIZE * 1.15, score = new Float32Array(w * h); let best = 0, at = cy * w + cx, sum = 0, n = 0;
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const far = Math.hypot(x - cx, (y - cy) * 1.15) / reach; if (far > 1) continue; let a = 0, b = 0, dark = 0, d = 0;
    for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const q = (y + j) * w + x + i, k = (3 - Math.abs(i)) * (3 - Math.abs(j)); a += left[q] * k; b += right[q] * k; }
    for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (i * i + j * j < 13) { dark += soft[(y + j) * w + x + i]; d++; }
    const s = (Math.sqrt(a * b) + .06 * (a + b)) * (.25 + .75 * (1 - (dark / d - low) / span)) * (1 - .3 * far * far); score[y * w + x] = s; sum += s; n++; if (s > best) { best = s; at = y * w + x; }
  }
  let sx = 0, sy = 0, all = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const s = score[at + j * w + i] ** 2; all += s; sx += (at % w + i) * s; sy += (((at / w) | 0) + j) * s; }
  return all ? { x: (sx / all - cx) / SIZE, y: (sy / all - cy) / SIZE, sure: best / (sum / n) } : { x: 0, y: 0, sure: 0 };
}

/** `apart` is the distance between both pupils in the picture: an iris is about 11.7 mm wide, and pupils stand 63 mm apart. */
export function pupil(canvas, [x, y], apart) {
  const r = apart * .0925, k = SIZE / r, c = document.createElement('canvas'); c.width = WIDE; c.height = HIGH; if (r < 3) return [x, y];
  const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.setTransform(k, 0, 0, k, WIDE / 2 - x * k, HIGH / 2 - y * k); q.drawImage(canvas, 0, 0);
  const d = q.getImageData(0, 0, WIDE, HIGH).data, g = new Float32Array(WIDE * HIGH); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  const f = iris(g); return f.sure > 1.7 ? [x + f.x * r, y + f.y * r] : [x, y];
}

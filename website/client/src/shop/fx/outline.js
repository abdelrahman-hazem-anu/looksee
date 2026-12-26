// Every pair starts here, as a drawing in millimetres. x runs from the nose (0) to the ear, y goes up.
// No pictures and no 3D library: the same numbers feed the drawings on the page, the 3D model and the product photos.
export const N = 144;                                            // points on one lens
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- The shapes, inside a box from -1 to 1. +x is the ear side, -x the nose side. ---------- */
const oval = (power, lean = 0) => Array.from({ length: 240 }, (_, i) => { const a = i / 240 * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), power) + Math.pow(Math.abs(s), power), -1 / power); return [c * k * (1 + lean * s * k), s * k]; });
/** A closed soft curve through every point. */
const through = pts => pts.flatMap((p1, i) => { const n = pts.length, p0 = pts[(i + n - 1) % n], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]; return Array.from({ length: 20 }, (_, j) => { const t = j / 20, f = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t); return [f(0), f(1)]; }); });
/** Straight sides with soft corners. */
const cut = (pts, soft) => pts.flatMap((p, i) => { const n = pts.length, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(.48, soft / d); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }, s = to(a), e = to(b); return Array.from({ length: 13 }, (_, j) => { const t = j / 12, u = 1 - t; return [u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]; }); });

export const SHAPES = {
  round: { name: 'Round', make: () => oval(2) },
  panto: { name: 'Panto', make: () => through([[1, .16], [.93, .58], [.60, .92], [0, 1], [-.60, .94], [-.93, .62], [-1, .18], [-.90, -.34], [-.56, -.83], [-.03, -1], [.50, -.86], [.88, -.38]]) },
  oval: { name: 'Oval', make: () => oval(2.2) },
  square: { name: 'Square', make: () => oval(4.4, .045) },
  slim: { name: 'Slim', make: () => oval(5.4, .03) },
  cat: { name: 'Cat eye', make: () => through([[1, .90], [.62, .93], [.02, .78], [-.62, .70], [-.96, .38], [-.95, -.16], [-.66, -.74], [-.08, -1], [.46, -.86], [.82, -.34], [.98, .36]]) },
  hexagon: { name: 'Hexagon', make: () => cut([[1, .06], [.58, 1], [-.58, 1], [-1, .06], [-.55, -1], [.55, -1]], .30) },
  aviator: { name: 'Aviator', make: () => through([[1, .42], [.90, .80], [.50, .97], [-.15, 1], [-.72, .91], [-.99, .58], [-.93, .10], [-.70, -.43], [-.33, -.84], [.12, -1], [.57, -.80], [.89, -.27]]) },
  navigator: { name: 'Navigator', make: () => through([[1, .46], [.93, .88], [.50, 1], [-.30, 1], [-.84, .92], [-1, .58], [-.93, .06], [-.76, -.50], [-.48, -.90], [.02, -1], [.60, -.95], [.90, -.60], [.99, -.06]]) },
  butterfly: { name: 'Butterfly', make: () => through([[1, .58], [.88, .94], [.32, .97], [-.40, .84], [-.88, .62], [-1, .16], [-.88, -.44], [-.50, -.90], [.06, -1], [.62, -.85], [.94, -.28]]) },
  mask: { name: 'Mask', whole: true, make: () => { const half = [[0, .82], [.34, .90], [.70, 1], [.92, .90], [1, .52], [.97, .02], [.86, -.48], [.66, -.84], [.44, -1], [.26, -.86], [.14, -.46], [0, -.26]]; return through([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]); } },
};

const cache = new Map();
/** The outline as a distance from the middle for N equal angles, so any shape can turn into any other. */
export function rays(shape) {
  if (cache.has(shape)) return cache.get(shape);
  const raw = SHAPES[shape].make(), xs = raw.map(p => p[0]), ys = raw.map(p => p[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pts = raw.map(([x, y]) => [(x - box[0]) / (box[1] - box[0]) * 2 - 1, (y - box[2]) / (box[3] - box[2]) * 2 - 1]);
  const mid = shape === 'mask' ? .34 : 0, out = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a); let best = 0;
    for (let j = 0; j < pts.length; j++) {
      const [x1, y1] = pts[j], [x2, y2] = pts[(j + 1) % pts.length], ax = x1, ay = y1 - mid, dx = x2 - x1, dy = y2 - y1, det = c * dy - s * dx; if (Math.abs(det) < 1e-9) continue;
      const r = (ax * dy - ay * dx) / det, t = (ax * s - ay * c) / det; if (r > 0 && t >= -1e-6 && t <= 1.000001) best = Math.max(best, r);
    }
    out.push([c * best, s * best + mid]);
  }
  cache.set(shape, out); return out;
}
/** One lens in millimetres around its own middle. */
export const lensOf = ({ shape, a, b }) => rays(shape).map(([x, y]) => [x * a / 2, y * b / 2]);
/** Where the middle of a lens is, counted from the nose. A mask has one lens in the middle. */
export const middleOf = m => SHAPES[m.shape].whole ? 0 : (m.a + m.gap) / 2;
export const wideOf = m => SHAPES[m.shape].whole ? m.a : 2 * m.a + m.gap + 2 * m.end;

/** Fills in what a product does not say. */
export const complete = m => {
  const metal = m.build === 'metal', mask = SHAPES[m.shape].whole;
  return { build: 'acetate', a: 49, b: 42, gap: 21, temple: 145, rim: metal ? 1.15 : 3.6, low: .82, corner: metal ? 1.4 : 4.6, lift: 0, end: metal ? 5.5 : 7.5, bridge: metal ? 2 : 7, bridgeY: .30, arch: metal ? 2.4 : 1.4, hingeY: metal ? .34 : .52, thick: metal ? 1.8 : 4.4, curve: mask ? 98 : 260, arm: metal ? 1.1 : 11, key: false, bar: false, cut: .12, tilt: 7, ...m };
};

/* ---------- Distances. Less than 0 is inside. ---------- */
function toPoly(poly, x, y) {
  let d = 1e9, sign = 1;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), px = wx - ex * t, py = wy - ey * t;
    d = Math.min(d, px * px + py * py); const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sign = -sign;
  }
  return sign * Math.sqrt(d);
}
const toBar = (x, y, ax, ay, bx, by, r) => { const ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); return Math.hypot(x - ax - ex * t, y - ay - ey * t) - r; };
/** Joins two parts with a soft inner corner, the way acetate is polished. */
const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };

/** Lines where the distance is 0, as closed loops. */
function trace(f, x0, y0, nx, ny, step) {
  const v = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(x0 + i * step, y0 + j * step);
  const next = new Map(), at = (i, j) => v[j * (nx + 1) + i], point = new Map();
  const edge = (i, j, side) => { // 0 bottom, 1 right, 2 top, 3 left: the same edge has the same key from both cells
    const key = side === 0 ? `${i},${j},h` : side === 2 ? `${i},${j + 1},h` : side === 3 ? `${i},${j},v` : `${i + 1},${j},v`;
    if (!point.has(key)) { const [ia, ja, ib, jb] = side === 0 ? [i, j, i + 1, j] : side === 2 ? [i, j + 1, i + 1, j + 1] : side === 3 ? [i, j, i, j + 1] : [i + 1, j, i + 1, j + 1], a = at(ia, ja), b = at(ib, jb), t = a / (a - b); point.set(key, [x0 + (ia + (ib - ia) * t) * step, y0 + (ja + (jb - ja) * t) * step]); }
    return key;
  };
  const LINES = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 2], [1, 0]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 3], [2, 1]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = (at(i, j) < 0 ? 1 : 0) | (at(i + 1, j) < 0 ? 2 : 0) | (at(i + 1, j + 1) < 0 ? 4 : 0) | (at(i, j + 1) < 0 ? 8 : 0); for (const [a, b] of LINES[c] || []) next.set(edge(i, j, a), edge(i, j, b)); }
  const loops = []; while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(point.get(k)); const to = next.get(k); next.delete(k); k = to; } if (loop.length > 12) loops.push(loop); }
  return loops;
}
export const area = loop => loop.reduce((n, [x, y], i) => { const [a, b] = loop[(i + 1) % loop.length]; return n + (x * b - a * y) / 2; }, 0);
/** The same loop with points at equal steps, counter-clockwise, and with the small shakes of the grid taken out. */
export function even(loop, step, calm = 3) {
  if (area(loop) < 0) loop = [...loop].reverse();
  const long = loop.map((p, i) => Math.hypot(loop[(i + 1) % loop.length][0] - p[0], loop[(i + 1) % loop.length][1] - p[1])), total = long.reduce((a, b) => a + b, 0), n = Math.max(24, Math.round(total / step)); let out = [], i = 0, run = 0;
  for (let k = 0; k < n; k++) { const want = k / n * total; while (run + long[i] < want) run += long[i++]; const t = long[i] ? (want - run) / long[i] : 0, a = loop[i], b = loop[(i + 1) % loop.length]; out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  for (let r = 0; r < calm; r++) out = out.map((p, k) => { const a = out[(k + n - 1) % n], b = out[(k + 1) % n]; return [p[0] * .5 + (a[0] + b[0]) * .25, p[1] * .5 + (a[1] + b[1]) * .25]; });
  return out;
}

/** The front of an acetate pair: one outer line around both lenses. `half` keeps only the brow over each lens. */
export function front(m, step = .75) {
  const lens = lensOf(m).map(([x, y]) => [x + middleOf(m), y]), wide = wideOf(m) / 2, top = m.b / 2, yb = m.bridgeY * top, yh = m.hingeY * top, r = m.bridge / 2, inner = m.gap / 2;
  const f = (x, y) => {
    x = Math.abs(x); const d = toPoly(lens, x, y), high = smooth(-.7 * top, .8 * top, y);
    let rim = d - mix(m.rim * m.low, m.rim, high);
    rim = melt(rim, toBar(x, y, middleOf(m) + m.a * .40, yh, wide - m.corner, yh + m.lift, m.corner), 6);
    if (m.build === 'brow') return Math.max(rim, .4 - d, m.cut * top - (x - middleOf(m)) * .05 - y);
    let all = melt(rim, toBar(x, y, 0, yb + m.arch, inner + 1.5, yb, r), m.key ? 4.5 : 8);
    all = melt(all, toBar(x, y, inner - .4, -.02 * top, inner + .6, -.36 * top, 2.5), 6);   // the pads that rest on the nose
    return all;
  };
  const y0 = -top - 9, x0 = -wide - 6, loops = trace(f, x0, y0, Math.ceil(2 * -x0 / step), Math.ceil((2 * top + 24) / step), step).filter(l => area(l) > 40 || area(l) < -40);
  return loops.map(l => even(l, 1.15)).filter(l => area(l) > 40);
}

/* ---------- One shape turning into another ---------- */
/** `n` points at equal steps along a closed line, starting at its highest point in the middle. */
function steps(loop, n) {
  let first = 0; loop.forEach((p, i) => { if (Math.abs(p[0]) < 1.2 && (Math.abs(loop[first][0]) >= 1.2 || p[1] > loop[first][1])) first = i; });
  const line = [...loop.slice(first), ...loop.slice(0, first)], long = line.map((p, i) => Math.hypot(line[(i + 1) % line.length][0] - p[0], line[(i + 1) % line.length][1] - p[1])), total = long.reduce((x, y) => x + y, 0), out = [];
  for (let k = 0, i = 0, run = 0; k < n; k++) { const want = k / n * total; while (run + long[i] < want) run += long[i++]; const t = long[i] ? (want - run) / long[i] : 0, p = line[i], q = line[(i + 1) % line.length]; out.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
  return out;
}
/** A pair as three lines that always have the same number of points: [outside, right lens, left lens]. */
export function figure(raw) {
  const m = { ...complete(raw), build: 'acetate' }, whole = SHAPES[m.shape].whole; if (m.rim < 3) Object.assign(m, complete({ ...raw, build: 'acetate', rim: 3.1, bridge: 5.5, corner: 4.2, arch: 1.4, bar: false }));
  let right, outside;
  if (whole) { // one big lens: each half of it plays the part of a lens
    const all = lensOf(m), half = [...all.slice(N * .75), ...all.slice(0, N / 4 + 1)].map(([x, y]) => [Math.max(-.15, x), y]); right = even(half, 2, 0); const turn = right.reduce((k, p, i) => Math.atan2(p[1], p[0] - m.a / 4) ** 2 < Math.atan2(right[k][1], right[k][0] - m.a / 4) ** 2 ? i : k, 0); const line = [...right.slice(turn), ...right.slice(0, turn)]; right = Array.from({ length: N }, (_, i) => { const v = i / N * line.length, k = Math.floor(v), p = line[k], q = line[(k + 1) % line.length]; return [mix(p[0], q[0], v - k), mix(p[1], q[1], v - k)]; });
    outside = trace((x, y) => toPoly(all, x, y) - 2.6, -m.a / 2 - 6, -m.b / 2 - 6, Math.ceil(m.a + 12), Math.ceil(m.b + 12), 1).map(l => even(l, 1.15));
  } else { right = lensOf(m).map(([x, y]) => [x + middleOf(m), y]); outside = front(m, 1); }
  outside.sort((x, y) => area(y) - area(x)); return [steps(outside[0], 360), right, right.map(([x, y]) => [-x, y])];
}

/* ---------- As drawings on the page ---------- */
const p2 = v => Math.round(v * 100) / 100;
export const pathOf = (loop, flip = 1) => 'M' + loop.map(([x, y]) => `${p2(x * flip)} ${p2(-y)}`).join('L') + 'Z';
/** Everything a flat drawing needs: { box, body, lenses, wires }. */
export function drawing(m) {
  const c = middleOf(m), lens = lensOf(m), whole = SHAPES[m.shape].whole, W = wideOf(m), top = m.b / 2, H = m.b + 26;
  const lenses = whole ? [pathOf(lens)] : [pathOf(lens.map(([x, y]) => [x + c, y])), pathOf(lens.map(([x, y]) => [x + c, y]), -1)];
  const body = m.build === 'metal' || whole ? '' : front(m, 1).map(l => pathOf(l)).join('');
  const yb = m.bridgeY * top, yh = m.hingeY * top, from = m.gap / 2 + .8, wires = [];
  if (m.build !== 'acetate' && !whole) { wires.push(`M${-from} ${p2(-yb)}Q0 ${p2(-yb - m.arch * 2.2)} ${from} ${p2(-yb)}`); if (m.bar) wires.push(`M${p2(-c + m.a * .12)} ${p2(-top)}H${p2(c - m.a * .12)}`); }
  if (m.build === 'metal') for (const s of [-1, 1]) wires.push(`M${p2(s * (c + m.a * .47))} ${p2(-yh)}H${p2(s * W / 2)}`);
  return { box: [-W / 2 - 3, -H / 2, W + 6, H], body, lenses, wires };
}

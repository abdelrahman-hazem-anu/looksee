// Turns a drawing into a solid pair of glasses, as plain lists of points. x to the side, y up, z towards you. Millimetres.
// Parts: body (acetate), metal, lens, pad. The page gives them their colours.
import { ShapeUtils, Vector2 } from 'three';
import { complete, front, lensOf, middleOf, N, SHAPES, smooth, wideOf } from './outline.js';
export { complete };

const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
class Part { constructor() { this.p = []; this.n = []; this.i = []; } get size() { return this.p.length / 3; } add(p, n) { this.p.push(...p); this.n.push(...n); return this.size - 1; } face(...i) { this.i.push(...i); } quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); } }
const unit = v => { const d = Math.hypot(...v) || 1; return v.map(x => x / d); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Which way is out, for every point of a counter-clockwise loop. */
const outward = loop => loop.map((_, i) => { const n = loop.length, a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dy / d, -dx / d]; });

/** A flat piece with polished edges: straight walls, and rounded corners front and back. */
function slab(part, outer, holes, thick, soft, back = soft * .6) {
  const rings = [], STEPS = 5, add = (loop, sign) => {
    const out = outward(loop), rows = [];
    for (let k = 0; k <= STEPS; k++) { const a = k / STEPS * TAU / 4, s = Math.sin(a), c = Math.cos(a); rows.push(loop.map(([x, y], i) => { const [ox, oy] = out[i], o = -soft * (1 - c); return part.add([x + ox * o * sign, y + oy * o * sign, thick / 2 - soft * (1 - s)], [ox * c * sign, oy * c * sign, s]); })); }
    rows.reverse();
    for (let k = 0; k <= STEPS; k++) { const a = k / STEPS * TAU / 4, s = Math.sin(a), c = Math.cos(a); rows.push(loop.map(([x, y], i) => { const [ox, oy] = out[i], o = -back * (1 - c); return part.add([x + ox * o * sign, y + oy * o * sign, -thick / 2 + back * (1 - s)], [ox * c * sign, oy * c * sign, -s]); })); }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0, n = loop.length; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]]; sign > 0 ? part.quad(a, d, c, b) : part.quad(a, b, c, d); }
    rings.push([rows[0], rows.at(-1)]);
  };
  add(outer, 1); for (const h of holes) add(h, -1);
  const flat = side => rings.map(r => r[side].map(i => new Vector2(part.p[i * 3], part.p[i * 3 + 1])));
  for (const side of [0, 1]) { const loops = flat(side), index = rings.flatMap(r => r[side]); for (const [a, b, c] of ShapeUtils.triangulateShape(loops[0], loops.slice(1).map(l => l.reverse() && l))) { const fix = i => { let k = i, r = 0; while (k >= rings[r][side].length) k -= rings[r++][side].length; return r ? rings[r][side][rings[r][side].length - 1 - k] : index[k]; }; const t = [fix(a), fix(b), fix(c)]; side ? part.face(t[0], t[2], t[1]) : part.face(...t); } }
}

/** A rod along a line. `size(t)` gives half its width and half its height, `power` how square it is. */
function rod(part, line, size, { power = 2, sides = 14, closed = false, up = [0, 1, 0], cap = true } = {}) {
  const rows = line.map((c, i) => {
    const n = line.length, a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u = typeof up === 'function' ? up(i) : up, side = unit(cross(along, u)), high = unit(cross(side, along)), [w, h] = size(i / (closed ? n : n - 1), i);
    return Array.from({ length: sides }, (_, k) => { const g = k / sides * TAU, co = Math.cos(g), si = Math.sin(g), e = 2 / power, x = Math.sign(co) * Math.pow(Math.abs(co), e), y = Math.sign(si) * Math.pow(Math.abs(si), e), nx = Math.sign(co) * Math.pow(Math.abs(co), 2 - e) / Math.max(w, .01), ny = Math.sign(si) * Math.pow(Math.abs(si), 2 - e) / Math.max(h, .01); return part.add([0, 1, 2].map(q => c[q] + side[q] * x * w + high[q] * y * h), unit([0, 1, 2].map(q => side[q] * nx + high[q] * ny))); });
  });
  for (let r = 0; r < rows.length - (closed ? 0 : 1); r++) { const a = rows[r], b = rows[(r + 1) % rows.length]; for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; part.quad(a[k], b[k], b[j], a[j]); } }
  if (!closed && cap) for (const [row, at, flip] of [[rows[0], 0, 1], [rows.at(-1), line.length - 1, 0]]) { const a = line[at ? at - 1 : 1], n = unit([0, 1, 2].map(q => line[at][q] - a[q])), ring = row.map(i => part.add(part.p.slice(i * 3, i * 3 + 3), n)), m = part.add(line[at], n); ring.forEach((v, k) => { const w = ring[(k + 1) % sides]; flip ? part.face(m, v, w) : part.face(m, w, v); }); }
}
const ball = (part, c, r, turn = [1, 0, 0, 1]) => { const rows = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; rows.push(Array.from({ length: 16 }, (_, k) => { const g = k / 16 * TAU, v = [Math.sin(a) * Math.cos(g), Math.cos(a), Math.sin(a) * Math.sin(g)], q = [v[0] * r[0], v[1] * r[1], v[2] * r[2]], n = unit([v[0] / r[0], v[1] / r[1], v[2] / r[2]]), spin = ([x, y, z]) => [x * turn[0] + z * turn[1], y, -x * turn[1] + z * turn[0]]; return part.add(spin(q).map((x, j) => x + c[j]), spin(n)); })); } for (let i = 0; i < 10; i++) for (let k = 0; k < 16; k++) { const j = (k + 1) % 16; part.quad(rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k]); } };
const curve = (pts, n) => { const at = t => { const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - k, [a, b, c, d] = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]]; return [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)); }; return Array.from({ length: n }, (_, i) => at(i / (n - 1))); };

/** Builds the pair. Returns { body, metal, lens, pad }, each { p, n, i }, plus the measures the page needs. */
export function build(raw) {
  const m = complete(raw), parts = { body: new Part(), metal: new Part(), lens: new Part(), pad: new Part() }, whole = SHAPES[m.shape].whole, c = middleOf(m), lens = lensOf(m), W = wideOf(m) / 2, top = m.b / 2, yh = m.hingeY * top;
  const both = f => { for (const s of [1, -1]) f(s); }, right = s => (s > 0 ? lens : [...lens].reverse()).map(([x, y]) => [s * (x + c), y]);

  if (m.build === 'acetate' && !whole) { slab(parts.body, front(m)[0], [right(1), right(-1)], m.thick, Math.min(1.5, m.rim * m.low * .38)); both(s => rod(parts.metal, [[s * (W - 5.4), yh + m.lift, m.thick / 2 - .3], [s * (W - 5.4), yh + m.lift, m.thick / 2 + .28]], () => [1.15, 1.15], { up: [0, 1, 0], sides: 16 })); }
  if (m.build === 'brow') for (const l of front(m)) slab(parts.body, l, [], m.thick, 1.35);
  if (m.build !== 'acetate' || whole) {
    const r = m.build === 'brow' ? .75 : whole ? .9 : m.rim;
    if (whole) rod(parts[m.wire === 'metal' ? 'metal' : 'body'], lens.map(([x, y]) => [x, y, 0]), () => [r, r * 1.25], { closed: true, sides: 10, up: i => [lens[i][0], lens[i][1] - .34 * top, 0] });
    else both(s => rod(parts.metal, right(s).map(([x, y]) => [x, y, 0]), () => [r, r * 1.2], { closed: true, sides: 10, up: i => { const [x, y] = right(s)[i]; return [x - s * c, y, 0]; } }));
    if (!whole) {
      const yb = m.bridgeY * top, from = m.gap / 2 + .5;
      rod(parts.metal, curve([[-from, yb, 0], [-from * .5, yb + m.arch * .8, .9], [0, yb + m.arch, 1.2], [from * .5, yb + m.arch * .8, .9], [from, yb, 0]], 26), () => [m.bridge / 2, m.bridge / 2], { sides: 12 });
      if (m.bar) rod(parts.metal, curve([[-c + m.a * .10, top + .2, 0], [-c * .5, top + .9, .5], [0, top + 1.1, .7], [c * .5, top + .9, .5], [c - m.a * .10, top + .2, 0]], 30), () => [.95, .95], { sides: 10 });
    }
    both(s => {                                                       // soft pads on thin arms
      const x = whole ? m.a * .072 : m.gap / 2 - 1.4, y = whole ? -.30 * top : -.18 * top, hold = whole ? [s * (x + 2), y + 3, -.6] : [s * (m.gap / 2 + .9), .06 * top, -.5];
      rod(parts.metal, curve([hold, [s * (x + 2.6), y + 3, -4.4], [s * (x + .7), y, -4.6]], 12), () => [.42, .42], { sides: 8 });
      ball(parts.pad, [s * x, y, -5], [1.5, 4.4, 2.6], [Math.cos(s * -.5), Math.sin(s * -.5)]);
    });
    if (m.build === 'metal') both(s => rod(parts.metal, curve([[s * (c + m.a * .49), yh, 0], [s * (W - 2), yh, .3], [s * (W + .2), yh, -1.6], [s * (W + .4), yh, -6]], 16), () => [1, 1.5], { sides: 10 }));
  }

  // The lens: a shallow dome, thinnest at the rim.
  const dome = whole ? 0 : 1.7, RINGS = 14, middles = [], edge = [], glass = (loop, mx, my, side) => {
    middles.push(parts.lens.size);
    const rows = []; for (let k = 0; k <= RINGS; k++) { const t = k / RINGS; rows.push(loop.map(([x, y]) => { edge.push(side, t); const px = mx + (x - mx) * t, py = my + (y - my) * t, q = dome * (1 - t * t); return parts.lens.add([px, py, q - .2], unit([(px - mx) * dome * 2 / (m.a * m.a / 4), (py - my) * dome * 2 / (m.b * m.b / 4), 1])); })); }
    const flip = area2(loop) < 0; for (let k = 0; k < RINGS; k++) for (let i = 0; i < loop.length; i++) { const j = (i + 1) % loop.length, [a, b, c, d] = [rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][j]]; if (!k) flip ? parts.lens.face(a, c, b) : parts.lens.face(a, b, c); else flip ? parts.lens.quad(a, d, c, b) : parts.lens.quad(a, b, c, d); }
  };
  if (whole) glass(lens, 0, .34 * top, 0); else both(s => glass(right(s), s * c, 0, s));

  // The front bends around the face, then leans a little: the lower edge comes closer to the cheeks.
  const R = m.curve, lean = m.tilt / 180 * Math.PI, cl = Math.cos(lean), sl = Math.sin(lean), turn = (x, y, z) => [x, y * cl - z * sl, y * sl + z * cl];
  const bend = (x, y, z) => { const g = x / R; return turn((R + z) * Math.sin(g), y, (R + z) * Math.cos(g) - R); }, bendN = (x, n) => { const g = x / R, s = Math.sin(g), co = Math.cos(g); return turn(n[0] * co + n[2] * s, n[1], -n[0] * s + n[2] * co); };
  for (const part of Object.values(parts)) for (let i = 0; i < part.p.length; i += 3) { const x = part.p[i], n = bendN(x, part.n.slice(i, i + 3)), p = bend(x, part.p[i + 1], part.p[i + 2]); for (let q = 0; q < 3; q++) { part.p[i + q] = p[q]; part.n[i + q] = n[q]; } }

  // The arms: straight to the ear, then down behind it.
  both(s => {
    const metal = m.build === 'metal', start = bend(whole ? s * (m.a / 2 - .4) : metal ? s * (W + .4) : s * (W - 2.2), whole ? .46 * top : yh + m.lift, metal ? -6 : whole ? -.8 : -m.thick / 2 + .1), L = m.temple, ear = L - 40, out = m.out ?? (whole ? 2 : 5);
    const path = []; for (let d = 0, y = 0, z = 0; d <= L + .5; d += .5) { path.push([y, z]); const g = .012 + .66 * smooth(ear - 15, ear + 17, d); y -= Math.sin(g) * .5; z -= Math.cos(g) * .5; }
    const at = u => { const d = u * L * 2, k = Math.min(path.length - 2, Math.floor(d)), t = d - k; return [s * (start[0] * s + out * smooth(0, .5, u) - 8 * smooth(.6, 1, u)), start[1] + mix(path[k][0], path[k + 1][0], t), start[2] + mix(path[k][1], path[k + 1][1], t)]; };
    const us = [...Array.from({ length: 62 }, (_, i) => i / 61 * (1 - 5 / L)), ...Array.from({ length: 9 }, (_, i) => 1 - 5 / L * Math.cos((i + 1) / 9 * TAU / 4))], line = us.map(at);   // closer together at the tip, so it ends round
    const end = u => { const d = (1 - u) * L; return d < 5 ? Math.sqrt(Math.max(.0004, 1 - (1 - d / 5) ** 2)) : 1; };
    if (metal || m.arms === 'metal') {
      rod(parts.metal, line.slice(0, 40), () => [m.arm * .62, m.arm * 1.05], { sides: 10 });
      const from = 34; rod(parts.body, line.slice(from), (_, i) => { const u = us[from + i], k = end(u), g = smooth(us[from], us[from] + .05, u); return [mix(1.1, 1.75, g) * k, mix(1.4, mix(2.1, 2.9, smooth(.62, .92, u)), g) * k]; }, { sides: 16, power: 2.4 });
    } else {
      const h0 = m.arm / 2, first = whole ? h0 * .8 : Math.min(h0, m.corner * .97), h1 = Math.min(h0, 3.4), h2 = Math.max(3.9, h1), high = u => u < .5 ? mix(mix(first, h0, smooth(0, .24, u)), h1, smooth(.12, .55, u)) : mix(h1, h2, smooth(.62, .94, u));
      const level = u => { const p = at(u); p[1] += first - high(u); return p; };                                        // the upper edge runs straight, the lower edge does the tapering
      rod(parts.body, us.map(level), (_, i) => { const u = us[i], k = end(u); return [mix(2.1, 1.65, smooth(0, .4, u)) * k, high(u) * k]; }, { sides: 24, power: 4 });
      rod(parts.metal, us.filter(u => u > .075 && u < .93).map(level), () => [.42, .7], { sides: 8 });                  // the steel core, seen in clear acetate
      if (!whole) for (const q of [.036, .058]) { const p = level(q); rod(parts.metal, [[p[0] + s * 1.7, p[1], p[2]], [p[0] + s * 2.3, p[1], p[2]]], () => [.85, .85], { up: [0, 1, 0], sides: 12 }); }
    }
    const tall = metal ? 1.6 : 3.2; rod(parts.metal, [[start[0] - s * 2.5, start[1] - tall, start[2] - .4], [start[0] - s * 2.5, start[1] + tall, start[2] - .4]], () => [1.1, 1.1], { up: [0, 0, 1], sides: 10 });   // the hinge
  });
  // `edge` tells each point of a lens which side it is on and how close it is to the rim; `middles` is where each lens has its centre.
  return { ...parts, edge, middles: middles.map(i => parts.lens.p.slice(i * 3, i * 3 + 3)), model: m, wide: whole ? m.a : W * 2, high: m.b };
}
const area2 = loop => loop.reduce((n, [x, y], i) => { const [a, b] = loop[(i + 1) % loop.length]; return n + x * b - a * y; }, 0);
export { N };

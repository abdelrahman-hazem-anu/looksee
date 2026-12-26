// What frames, lenses and the black head are made of on the page, and the room they mirror.
import { BackSide, BufferAttribute, BufferGeometry, Color, FrontSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry } from 'three';
import { BASE } from '../../core/base.js';

/** Acetate: colour, and how much of it you cannot see through. */
const BODY = { black: ['#0c0b0d', 1], milk: ['#efece2', 1], pine: ['#0d3a2b', 1], tortoise: ['#ffffff', 1], crystal: ['#effff7', .16], smoke: ['#56535f', .66], mint: ['#3fdc8c', .5], violet: ['#7430ee', .72] };
/** Steel: colour, roughness, how metallic. */
const METAL = { silver: ['#eceef0', .2, 1], gunmetal: ['#5f626b', .26, 1], black: ['#1b1a1d', .3, .5] };
/** Lenses. On the front page the world you see through one has its own ground and letters, and `coat` is the shine that shows on dark things.
 *  Everywhere else a lens is plain glass: `film` is how much red, green and blue light comes through, and `own` a little colour of its own. */
export const LENS = {
  clear: { ground: '#93f5bf', word: '#181616', coat: '#dffcec', add: .012, film: [.97, 1, .98] },
  mint: { ground: '#b4f8d4', word: '#181616', coat: '#6deaa5', add: .16, film: [.62, .96, .76] },
  violet: { ground: '#7f35ef', word: '#d3f8e4', coat: '#7f35ef', add: .62, film: [.50, .17, .80], own: [.085, .014, .345] },
  smoke: { ground: '#2f5d48', word: '#d3f8e4', coat: '#4b4754', add: .5, film: [.27, .27, .30] },
  green: { ground: '#1a6b42', word: '#d3f8e4', coat: '#1f5a3c', add: .5, film: [.18, .34, .25] },
  black: { ground: '#14241d', word: '#6deaa5', coat: '#1d1a20', add: .7, film: [.075, .075, .085] },
  fade: { ground: '#93f5bf', word: '#181616', coat: '#dffcec', add: .012, fade: '#3a3741', film: [.95, .97, .96] },
};

/** A photo studio around the origin: dark walls, a large light overhead, strips at the sides, mint behind, violet below.
 *  `plain` is a white room, for a pair that sits on your own photo. */
export function room(renderer, plain = false) {
  const s = new Scene(), pmrem = new PMREMGenerator(renderer);
  s.add(new Mesh(new SphereGeometry(20, 24, 12), new MeshBasicMaterial({ color: plain ? new Color(.16, .16, .16) : new Color(.012, .016, .014), side: BackSide })));
  const box = (w, h, x, y, z, c, k, turn = 0) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateZ(turn); s.add(m); };
  box(11, 5, 0, 10, 1.5, '#f6fffa', 5); box(1.9, 11, -9, 3, 6, '#ffffff', 6); box(1, 9, 9.5, 2, 5, '#f2fff8', 4.4);
  box(1.3, 13, -4.6, 1, 12, '#ffffff', 2.6, .4); const [back, low] = plain ? ['#ffffff', '#8c8478'] : ['#6deaa5', '#7f35ef']; box(4, 13, 9, 2, -7, back, plain ? 2.4 : 5.5); box(4, 13, -9.5, 2, -7, back, plain ? 2 : 4.2); box(12, 3.4, 0, -10, 4.5, low, plain ? 1.2 : 3.2);
  const map = pmrem.fromScene(s, .012).texture; pmrem.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return map;
}

const toGeometry = part => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(part.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(part.n), 3)); g.setIndex(new BufferAttribute(new Uint32Array(part.i), 1)); return g; };

/** Night tortoise: dark acetate with moss-coloured clouds, drawn from the point's place in the frame. */
const clouds = material => { material.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vAt;
    float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `vec3 q = vAt * .17; float n = n3(q + 2.2 * n3(q * .7)) * .62 + n3(q * 2.3 + 7.) * .38;
    diffuseColor.rgb = mix(mix(vec3(.0025, .0035, .0028), vec3(.021, .040, .023), smoothstep(.40, .56, n)), vec3(.17, .27, .15), smoothstep(.60, .84, n));`);
}; return material; };
/** Clear acetate: you see through the flat parts, while the edges and the reflections stay solid. */
const see = material => { material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rimLight = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
  outgoingLight += vec3(.55, .95, .74) * rimLight * .5; diffuseColor.a = clamp(diffuseColor.a + rimLight * .55 + dot(totalSpecular, vec3(.45)), 0., 1.);
  #include <opaque_fragment>`); }; return material; };

/** Builds the frame from the lists in model.js. Millimetres; nothing here knows where it will stand. */
export function dress(parts, look) {
  const group = new Group(), [hex, solid] = BODY[look.body] || BODY.black, [steel, rough, metal] = METAL[look.metal || 'silver'];
  if (parts.body.i.length) {
    const g = toGeometry(parts.body), base = { color: hex, roughness: look.body === 'milk' ? .24 : .13, metalness: 0 };
    if (solid === 1) group.add(new Mesh(g, look.body === 'tortoise' ? clouds(new MeshStandardMaterial(base)) : new MeshStandardMaterial(base)));
    else [BackSide, FrontSide].forEach((side, i) => { const m = new Mesh(g, see(new MeshStandardMaterial({ ...base, roughness: .1, envMapIntensity: 1.5, transparent: true, opacity: solid, side, depthWrite: side === FrontSide }))); m.renderOrder = 3 + i; group.add(m); });
  }
  if (parts.metal.i.length) group.add(new Mesh(toGeometry(parts.metal), new MeshStandardMaterial({ color: steel, roughness: rough, metalness: metal, envMapIntensity: 1.25 })));
  if (parts.pad.i.length) { const m = new Mesh(toGeometry(parts.pad), new MeshStandardMaterial({ color: '#e9f6ef', roughness: .25, transparent: true, opacity: .5 })); m.renderOrder = 2; group.add(m); }
  return group;
}
export function lensGeometry(parts) { const g = toGeometry(parts.lens); g.setAttribute('edge', new BufferAttribute(new Float32Array(parts.edge), 2)); return g; }

/** The head: black on the front page, and dark grey in the try-on, where a black pair has to stand out. Towards the bottom it turns into the flat colour of what it grows out of. */
export const headSkin = (color = '#0a090b', sink = '#181616') => { const m = new MeshStandardMaterial({ color, roughness: .2, metalness: 0, envMapIntensity: 1.15 }); m.onBeforeCompile = s => {
  s.uniforms.sink = m.userData.sink = { value: new Color(sink) };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform vec3 sink;').replace('#include <opaque_fragment>', 'outgoingLight = mix(sink, outgoingLight, smoothstep(-19.5, -13.5, vHigh));\n#include <opaque_fragment>');
}; return m; };

/** Reads head.bin (see DESIGN.md): the scan, and how far the face comes forward around the nose. */
export async function loadHead(url = BASE + '/head.bin') {
  const answer = await fetch(url); if (!answer.ok) throw new Error('No head'); const b = await answer.arrayBuffer(), d = new DataView(b), n = d.getUint32(0, true), f = d.getUint32(4, true), k = d.getFloat32(8, true), m = d.getUint32(12, true), up = x => x + 3 & ~3;
  let o = 16; const nose = Float32Array.from(new Int16Array(b, o, m), x => x * k); o = up(o + m * 2);
  const pos = Float32Array.from(new Int16Array(b, o, n * 3), x => x * k); o = up(o + n * 6); const nor = new Int8Array(b, o, n * 3); o = up(o + n * 3);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3, true)); g.setIndex(new BufferAttribute(new Uint16Array(b, o, f), 1)); return { geometry: g, nose };
}
/** How far forward a pair stands when it rests on the nose (centimetres), `drop` below the eyes. */
export function rest(parts, nose, drop = .25) {
  let best = -99; for (const part of [parts.body, parts.metal, parts.pad]) for (let i = 0; i < part.p.length; i += 3) { const x = part.p[i] / 10, y = part.p[i + 1] / 10 - drop; if (Math.abs(x) > 2.2 || y < -3.3 || y > 2.9) continue; const a = nose[Math.round((y + 3.4) / .2) * 41 + Math.round((x + 4) / .2)]; best = Math.max(best, a - part.p[i + 2] / 10); }
  return best - .05;
}

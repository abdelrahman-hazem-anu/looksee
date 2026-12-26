// "Pick a shape": one large pair that turns into whichever shape you point at.
import { useEffect, useMemo, useRef, useState } from 'react';
import { plural } from '../../core/format.js';
import { onFrame, useCalm, useMedia, useSeen } from '../../core/motion.js';
import { Link } from '../../core/router.jsx';
import { shapesOf } from '../find.js';
import { figure } from '../fx/outline.js';

const line = pts => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${(-y).toFixed(1)}`).join('L') + 'Z', cache = new Map();
const figureOf = (id, items) => { if (!cache.has(id)) cache.set(id, figure(items.find(p => p.model?.shape === id).model)); return cache.get(id); };
/** From 0 to 1 with one soft bounce, like something you let go of. */
const spring = t => t <= 0 ? 0 : t > 1.1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(9 * t);

export default function Shapes({ items }) {
  const shapes = useMemo(() => shapesOf(items), [items]), [at, setAt] = useState(shapes[0]?.id), still = useCalm(), phone = useMedia('(max-width: 900px)'), [ref, near] = useSeen({ once: true, margin: '700px' });
  const paths = useRef([]), now = useRef(null), stop = useRef(null), list = useRef(null);
  const draw = pts => { now.current = pts; pts.forEach((loop, i) => { const d = line(loop); paths.current[i]?.setAttribute('d', d); if (i) paths.current[i + 2]?.setAttribute('d', d); }); };
  useEffect(() => {
    if (!near || !at) return; const goal = figureOf(at, items); stop.current?.(); if (!now.current || still) { draw(goal); return; }
    const from = now.current; let t = 0;
    // The change starts at the nose and runs outwards.
    stop.current = onFrame((_, dt) => { t += dt; const done = t > 1.3; draw(done ? goal : goal.map((loop, i) => loop.map(([x, y], k) => { const [a, b] = from[i][k], s = spring(t - Math.abs(x) * .0016); return [a + (x - a) * s, b + (y - b) * s]; }))); if (done) { stop.current(); stop.current = null; } });
    return () => stop.current?.();
  }, [at, near, items, still]);
  // The other shapes are worked out while the browser has nothing to do, so the first touch is not slow.
  useEffect(() => { if (!near) return; let gone = false; const rest = shapes.map(s => s.id), idle = window.requestIdleCallback || (f => setTimeout(f, 60)), next = () => { const id = rest.shift(); if (gone || !id) return; figureOf(id, items); idle(next); }; idle(next); return () => { gone = true; }; }, [near, shapes, items]);
  // On a phone the name in the middle of the screen is the one you see.
  useEffect(() => { if (!phone || !near) return; const io = new IntersectionObserver(es => { const e = es.find(x => x.isIntersecting); if (e) setAt(e.target.dataset.shape); }, { rootMargin: '-52% 0px -42% 0px' }); list.current.querySelectorAll('[data-shape]').forEach(x => io.observe(x)); return () => io.disconnect(); }, [phone, near, shapes]);
  const path = i => el => { paths.current[i] = el; };
  return (
    <section ref={ref} className="shapes wrap" aria-labelledby="shapes-title">
      <h2 id="shapes-title">Pick a shape first.</h2>
      <div className="shapes-in">
        <div className="shapes-figure" aria-hidden="true">
          <svg viewBox="-81 -35 162 70"><defs><clipPath id="shape-lenses"><path ref={path(3)} /><path ref={path(4)} /></clipPath></defs>
            <path ref={path(0)} className="shape-body" /><path ref={path(1)} className="shape-lens" /><path ref={path(2)} className="shape-lens" />
            <g clipPath="url(#shape-lenses)"><g className="shape-glint" key={at}><path d="M-60 40L-34 -40H-26L-52 40ZM-46 40L-20 -40H-18L-44 40ZM12 40L38 -40H46L20 40ZM26 40L52 -40H54L28 40Z" /></g></g></svg>
        </div>
        <ul ref={list} className="shapes-list">{shapes.map(s => <li key={s.id}><Link to={'/frames?shape=' + s.id} data-shape={s.id} data-on={s.id === at ? '' : undefined} onPointerEnter={e => e.pointerType === 'mouse' && setAt(s.id)} onFocus={() => setAt(s.id)}><span>{s.name}</span><span className="num" aria-hidden="true">{s.count}</span><span className="sr">, {plural(s.count, 'pair')}</span></Link></li>)}</ul>
      </div>
    </section>
  );
}

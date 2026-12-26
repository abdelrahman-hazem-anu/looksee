import { useEffect, useRef } from 'react';
import { clamp, ease, onFrame, useAwake, useCalm, useSeen } from '../../core/motion.js';

/** Soft things, and a round lens that shows the same things sharp. Point, or push the lens around. It wanders by itself until you do. */
export default function Loupe({ children, zoom = 1, size = 200, className = '', from = [.3, .45] }) {
  const box = useRef(null), lens = useRef(null), inner = useRef(null), at = useRef({ x: 0, y: 0, tx: 0, ty: 0, free: true, w: 0, h: 0 }), [ref, seen] = useSeen(), awake = useAwake(), still = useCalm();
  const place = () => { const a = at.current, d = lens.current?.offsetWidth / 2; if (!d) return; lens.current.style.transform = `translate(${a.x - d}px, ${a.y - d}px)`; inner.current.style.transform = `translate(${d - 6 - a.x * zoom}px, ${d - 6 - a.y * zoom}px) scale(${zoom})`; };
  useEffect(() => { const el = box.current, f = () => { const a = at.current, first = !a.w; a.w = el.clientWidth; a.h = el.clientHeight; inner.current.style.width = a.w + 'px'; inner.current.style.height = a.h + 'px'; if (first) { a.x = a.tx = a.w * from[0]; a.y = a.ty = a.h * from[1]; } else { a.tx = clamp(a.tx, 0, a.w); a.ty = clamp(a.ty, 0, a.h); if (still) { a.x = a.tx; a.y = a.ty; } } place(); }, o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, [zoom, still]); // eslint-disable-line
  useEffect(() => seen && awake && !still ? onFrame((t, dt) => { const a = at.current; if (a.free) { a.tx = a.w * (.5 + .36 * Math.sin(t * .42 + 4)); a.ty = a.h * (.5 + .26 * Math.sin(t * .67 + 1)); } a.x = ease(a.x, a.tx, a.free ? 2 : 14, dt); a.y = ease(a.y, a.ty, a.free ? 2 : 14, dt); place(); }) : undefined, [seen, awake, still]); // eslint-disable-line
  const go = e => { const a = at.current, r = box.current.getBoundingClientRect(); a.free = false; a.tx = clamp(e.clientX - r.left, 0, a.w); a.ty = clamp(e.clientY - r.top, 0, a.h); if (still) { a.x = a.tx; a.y = a.ty; place(); } };
  return (
    <div ref={el => { box.current = el; ref(el); }} className={'loupe ' + className} style={{ '--loupe': typeof size === 'number' ? size + 'px' : size }} onPointerMove={e => (e.pointerType === 'mouse' || e.buttons) && go(e)} onPointerDown={go}>
      <div className="loupe-soft">{children}</div>
      <div ref={lens} className="loupe-lens" aria-hidden="true" onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}><div ref={inner} className="loupe-in" inert="">{children}</div></div>
    </div>
  );
}

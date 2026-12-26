// One pair, standing still. Drag to turn it, two fingers or the wheel with Ctrl to come closer. Its photo stands in until the live view is ready, or when 3D is not possible.
import { useEffect, useRef, useState } from 'react';
import { hasGL, onFrame, useAwake, useCalm, useSeen } from '../../core/motion.js';

const VIEWS = [['Front', 0, .14], ['Half turned', -.593, .283], ['From the side', -1.52, .1]];
export default function Stage({ product, look, scale = 1, photo, alt, onFail }) {
  const canvas = useRef(null), scene = useRef(null), fingers = useRef(new Map()), far = useRef(0), [box, seen] = useSeen(), awake = useAwake(), still = useCalm(), [live, setLive] = useState(false), [touched, setTouched] = useState(false);
  const fit = () => { const s = scene.current, r = canvas.current?.getBoundingClientRect(); if (s && r?.width) return s.resize(r.width, r.height, devicePixelRatio); };
  useEffect(() => {
    if (!hasGL()) { onFail?.(); return; } let gone = false, s, watch, wait; const el = canvas.current, lost = e => { e.preventDefault(); setLive(false); };
    import('../fx/table.js').then(async ({ Table }) => {
      if (gone) return; s = scene.current = new Table(el, still); el.addEventListener('webglcontextlost', lost); s.put(product.model, look); s.size = s.goSize = scale; fit(); s.frame(.016); setLive(true);
      watch = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { fit(); s.frame(.016); }, 120); }); watch.observe(el);
    }).catch(() => { if (!gone) onFail?.(); });
    return () => { gone = true; clearTimeout(wait); watch?.disconnect(); el.removeEventListener('webglcontextlost', lost); s?.dispose(); scene.current = null; setLive(false); };
  }, [product.id, still]); // eslint-disable-line
  const first = useRef(true); useEffect(() => { if (first.current) { first.current = false; return; } scene.current?.put(product.model, look); }, [JSON.stringify(look)]); // eslint-disable-line
  useEffect(() => { if (scene.current) scene.current.goSize = scale; }, [scale]);
  useEffect(() => live && seen && awake ? onFrame((t, dt) => { const s = scene.current; if (!s) return; s.frame(dt); if (s.pace(dt)) fit(); }) : undefined, [live, seen, awake]); // eslint-disable-line

  const spread = () => { const [a, b] = [...fingers.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const down = e => { if (!live) return; e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.current.size === 2) far.current = spread(); scene.current.grab(); setTouched(true); };
  const move = e => { const f = fingers.current, p = f.get(e.pointerId); if (!p || !scene.current) return; f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) { const d = spread(); scene.current.zoom(d / (far.current || d)); far.current = d; return; } if (f.size === 1) scene.current.drag(e.clientX - p[0], e.pointerType === 'mouse' ? e.clientY - p[1] : 0); };
  const up = e => { fingers.current.delete(e.pointerId); if (!fingers.current.size) scene.current?.drop(); };
  const key = e => { const s = scene.current, k = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -22], ArrowDown: [0, 22] }[e.key]; if (!s) return; if (k) { e.preventDefault(); s.drag(...k); s.speed = 0; } else if (e.key === '+' || e.key === '=') s.zoom(1.15); else if (e.key === '-') s.zoom(1 / 1.15); };
  useEffect(() => { const el = canvas.current, f = e => { if (!e.ctrlKey || !scene.current) return; e.preventDefault(); scene.current.zoom(Math.exp(-e.deltaY * .01)); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  return (
    <div ref={box} className="stage" data-live={live ? '' : undefined} data-touched={touched ? '' : undefined}>
      {photo && <img className="stage-photo" src={photo} alt={alt} width="1000" height="667" fetchpriority="high" />}
      <canvas ref={canvas} tabIndex={live ? 0 : -1} role="img" aria-label={live ? `${product.name} in 3D. Drag or use the arrow keys to turn it, plus and minus to change the size.` : undefined} aria-hidden={live ? undefined : 'true'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} />
      {live && <div className="stage-views" role="group" aria-label="Views">{VIEWS.map(([name, yaw, tip]) => <button key={name} type="button" onClick={() => { scene.current.face(yaw, tip); scene.current.goBig = 1; setTouched(true); }}>{name}</button>)}</div>}
      {live && <p className="stage-hint" aria-hidden="true">Drag to turn</p>}
    </div>
  );
}

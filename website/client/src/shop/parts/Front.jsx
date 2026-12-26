// The first thing you see. A picture is there at once; the live scene takes over as soon as it can be drawn.
import { useEffect, useMemo, useRef, useState } from 'react';
import { money } from '../../core/format.js';
import { hasGL, onFrame, useAwake, useCalm, useSeen } from '../../core/motion.js';
import { srcOf } from '../../core/pictures.js';
import { Link } from '../../core/router.jsx';

export default function Front({ items }) {
  const canvas = useRef(null), panel = useRef(null), scene = useRef(null), [box, seen] = useSeen(), awake = useAwake(), still = useCalm();
  const [live, setLive] = useState(false), [on, setOn] = useState(false);
  // The pair on the nose is one with violet lenses, as long as the shop has one.
  const pair = useMemo(() => { const list = (items || []).filter(p => p.model?.looks); return list.find(p => p.slug === 'voodoo') || list.find(p => Object.values(p.model.looks)[0].lens === 'violet') || list[0]; }, [items]);
  const fit = () => { const s = scene.current, r = canvas.current?.getBoundingClientRect(); if (s && r?.width) return s.resize(r.width, r.height, devicePixelRatio, panel.current.offsetHeight, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 90); };

  useEffect(() => {
    if (!pair || !hasGL()) return; let gone = false, s, watch, wait; const el = canvas.current, lost = e => { e.preventDefault(); setLive(false); };
    import('../fx/front.js').then(async ({ Front: Scene }) => {
      if (gone) return; s = scene.current = new Scene(el, still); s.names = (items || []).map(p => p.name); el.addEventListener('webglcontextlost', lost);
      if (!await s.open(pair.model, Object.values(pair.model.looks)[0])) return; await fit(); if (gone) return; s.frame(.016); setLive(true);
      watch = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(async () => { await fit(); if (!gone) s.frame(.016); }, 120); }); watch.observe(el); watch.observe(panel.current);
    }).catch(() => setLive(false));
    return () => { gone = true; clearTimeout(wait); watch?.disconnect(); el.removeEventListener('webglcontextlost', lost); s?.dispose(); scene.current = null; setLive(false); };
  }, [pair?.id, still]); // eslint-disable-line
  useEffect(() => live && seen && awake && !still ? onFrame((t, dt) => { const s = scene.current; if (!s) return; s.frame(dt); if (s.pace(dt)) fit(); }) : undefined, [live, seen, awake, still]); // eslint-disable-line
  useEffect(() => { const s = scene.current; if (!s || !live) return; s.on = on; s.pointer = null; if (still) s.frame(.016); }, [on, live, still]);
  useEffect(() => { if (!on) return; const f = e => { if (e.key === 'Escape') setOn(false); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [on]);

  const point = e => { const s = scene.current; if (!s || still || on) return; const r = canvas.current.getBoundingClientRect(); s.pointer = [e.clientX - r.left, e.clientY - r.top]; };
  const leave = () => { if (scene.current) scene.current.pointer = null; };
  return (
    <section ref={box} className="front" data-live={live ? '' : undefined} data-on={on ? '' : undefined} aria-labelledby="front-title">
      <picture className="front-still"><source media="(max-aspect-ratio: 17/20)" srcSet={srcOf('/front-tall.webp')} /><img src={srcOf('/front.webp')} alt="A glossy black head wearing black cat-eye glasses with violet lenses, in front of the soft words Good Looking" width="1600" height="1000" fetchpriority="high" /></picture>
      <canvas ref={canvas} aria-hidden="true" onPointerDown={point} onPointerMove={e => (e.pointerType === 'mouse' || e.buttons) && point(e)} onPointerLeave={leave} onPointerCancel={leave} onPointerUp={e => e.pointerType !== 'mouse' && leave()} />
      <div ref={panel} className="front-panel dark">
        <h1 id="front-title">Glasses for seeing, and for being seen.</h1>
        <div className="row"><Link className="btn btn-main" to="/frames">See the frames</Link>{live && <button type="button" className="btn btn-two" onClick={() => setOn(!on)}><span data-shown={on ? undefined : ''}>Put them on</span><span data-shown={on ? '' : undefined}>Take them off</span></button>}</div>
        {pair && <Link className="front-tag" to={'/frames/' + pair.slug}><b>{pair.name}</b><span className="num">{money(pair.price)}</span></Link>}
      </div>
    </section>
  );
}

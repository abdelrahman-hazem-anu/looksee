import { useEffect, useRef } from 'react';
import { ease, onFrame, useAwake, useCalm, useSeen } from '../../core/motion.js';
import { Link } from '../../core/router.jsx';

/** The ring from the eye test. `turn` is where the opening points, in degrees; 0 is right. */
export const Ring = ({ size, turn = 0, ground = 'var(--mint)' }) => <svg className="ring" width={size} height={size} viewBox="-2.5 -2.5 5 5" aria-hidden="true"><g transform={`rotate(${turn})`}><circle r="2" fill="none" stroke="currentColor" strokeWidth="1" /><rect x="1.2" y="-.5" width="1.6" height="1" fill={ground} /></g></svg>;

const SIZES = [1, .72, .5, .34, .23, .15, .1];
/** Seven rings that look at your pointer. Without one, they look around by themselves. */
export default function Rings() {
  const row = useRef(null), eyes = useRef(SIZES.map((_, i) => ({ a: i * .7, x: 0, y: 0 }))), point = useRef(null), [ref, seen] = useSeen(), awake = useAwake(), still = useCalm();
  useEffect(() => { if (!seen || still) return; const f = e => { if (e.pointerType === 'mouse' || e.type === 'pointerdown') point.current = [e.clientX, e.clientY, performance.now()]; }; addEventListener('pointermove', f, { passive: true }); addEventListener('pointerdown', f, { passive: true }); return () => { removeEventListener('pointermove', f); removeEventListener('pointerdown', f); }; }, [seen, still]);
  useEffect(() => seen && awake && !still ? onFrame((t, dt) => {
    const p = point.current, fresh = p && performance.now() - p[2] < 2600, rings = row.current.querySelectorAll('.ring');
    rings.forEach((el, i) => { const e = eyes.current[i]; let goal; if (fresh) { const r = el.getBoundingClientRect(); goal = Math.atan2(p[1] - r.top - r.height / 2, p[0] - r.left - r.width / 2); } else goal = Math.round(Math.sin(t * .37 + i * 1.9) * 2 + Math.sin(t * .21 + i) * 2) * Math.PI / 4; const d = Math.atan2(Math.sin(goal - e.a), Math.cos(goal - e.a)); e.a = ease(e.a, e.a + d, 9 - i * .6, dt); el.firstChild.setAttribute('transform', `rotate(${(e.a * 57.2958).toFixed(1)})`); });
  }) : undefined, [seen, awake, still]);
  return (
    <section ref={ref} className="rings wrap" aria-labelledby="rings-title">
      <div ref={row} className="rings-row" aria-hidden="true">{SIZES.map((s, i) => <span key={s} style={{ '--s': s }}><Ring turn={i * 45} /></span>)}</div>
      <div className="head-row"><h2 id="rings-title">Which way is the small one looking?</h2><Link className="btn" to="/eye-test">Take the eye test</Link></div>
    </section>
  );
}

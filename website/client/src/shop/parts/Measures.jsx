import { useMemo } from 'react';
import { useSeen } from '../../core/motion.js';
import { measures } from '../fit.js';
import { complete, drawing, middleOf } from '../fx/outline.js';

const mm = v => `${Math.round(v)} mm`;
/** The pair as a drawing with its numbers, for the width that is chosen. */
export default function Measures({ product, size }) {
  const model = product.model, d = useMemo(() => drawing(complete(model)), [model]), [ref, seen] = useSeen({ once: true, threshold: .3 }), n = measures(model, size), m = complete(model), W = model.wide / 2, c = middleOf(m), top = m.b / 2, up = top + 13, low = top + 15;
  const span = (x1, x2, y, text) => <g><path className="span" pathLength="1" d={`M${x1} ${y - 2.2}V${y + 2.2}M${x1} ${y}H${x2}M${x2} ${y - 2.2}V${y + 2.2}`} /><text x={(x1 + x2) / 2} y={y > 0 ? y + 8 : y - 4}>{text}</text></g>;
  return (
    <section ref={ref} className="measures" data-seen={seen ? '' : undefined} aria-labelledby="measures-title">
      <div className="measures-text"><h2 id="measures-title">Will it fit?</h2>
        {n.lens ? <p className="lead">Look inside the arm of the pair you wear now. The same three numbers are printed there: <b className="num">{Math.round(n.lens)} {'\u25a1'} {Math.round(n.gap)} {n.temple}</b>.</p> : <p className="lead">One lens, from temple to temple. Measure the pair you wear now from hinge to hinge and compare.</p>}
        <dl className="specs"><div><dt>Across the front</dt><dd>{mm(n.wide)}</dd></div>{n.lens && <><div><dt>One lens</dt><dd>{mm(n.lens)} wide, {mm(n.high)} high</dd></div><div><dt>Over the nose</dt><dd>{mm(n.gap)}</dd></div></>}<div><dt>The arms</dt><dd>{n.temple} mm</dd></div></dl></div>
      <svg viewBox={`${-W - 18} ${-up - 13} ${2 * W + 36} ${up + low + 24}`} role="img" aria-label={`Drawing of ${product.name}, ${mm(n.wide)} across`}>
        {d.body && <path className="measure-body" d={d.body} />}{d.lenses.map((p, i) => <path key={i} className={d.body ? 'measure-lens' : 'measure-lens measure-wire'} d={p} />)}{d.wires.map((p, i) => <path key={i} className="measure-line" d={p} />)}
        {span(-W, W, low, mm(n.wide))}{n.lens && span(c - m.a / 2, c + m.a / 2, -up, mm(n.lens))}{n.lens && span(-m.gap / 2, m.gap / 2, -up, mm(n.gap))}
        <g><path className="span" pathLength="1" d={`M${W + 5} ${-top}h4.4M${W + 7.2} ${-top}V${top}M${W + 5} ${top}h4.4`} /><text x={W + 10} y="2" className="to-right">{Math.round(n.high)}</text></g>
      </svg>
    </section>
  );
}

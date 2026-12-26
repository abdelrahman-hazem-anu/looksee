import { useMemo } from 'react';
import { complete, drawing } from '../fx/outline.js';

/** A small line drawing of a pair. */
export default function ShapeIcon({ model }) {
  const d = useMemo(() => drawing({ ...complete({ ...model, build: 'metal', bridge: undefined, corner: undefined }), rim: 1, arch: 2.4, bridgeY: .3, hingeY: .34 }), [model]);
  return <svg className="shape-icon" viewBox="-76 -28 152 56" aria-hidden="true">{d.lenses.map((p, i) => <path key={i} className="icon-lens" d={p} />)}{d.wires.map((p, i) => <path key={i} d={p} />)}</svg>;
}

// The prescription form. It can only make numbers that lenses are ground in, so there is nothing to get wrong but the reading.
import { useId } from 'react';

const steps = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => +(from + i * by).toFixed(2)), signed = n => (n > 0 ? '+' : '') + n.toFixed(2);
const SPH = steps(-12, 8, .25).reverse(), CYL = steps(-6, 0, .25).reverse(), PD = steps(48, 78, .5);
const num = v => v === '' ? undefined : Number(v), whole = v => Number.isInteger(v) && v >= 1 && v <= 180;

/** What is still missing, in plain words, or ''. */
export function rxGap(note) {
  for (const [key, name] of [['right', 'right'], ['left', 'left']]) { const e = note?.[key] || {}; if (e.sph === undefined) return `Pick the sphere of your ${name} eye.`; if (e.cyl === undefined) return `Pick the cylinder of your ${name} eye. If there is none, pick “None”.`; if (e.cyl && !whole(e.axis)) return `Write the axis of your ${name} eye, from 1 to 180.`; }
  return note.pd === undefined ? 'Pick the distance between your eyes.' : '';
}
/** The form keeps half-finished answers; the shop only wants the finished numbers. */
export const rxNote = n => { const eye = e => e.cyl ? { sph: e.sph, cyl: e.cyl, axis: e.axis } : { sph: e.sph, cyl: 0 }; return { right: eye(n.right), left: eye(n.left), pd: n.pd }; };

const Dial = ({ axis }) => <svg className="rx-dial" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="17.5" />{whole(axis) && <path d="M-17.5 0H17.5" transform={`rotate(${-axis})`} />}</svg>;
export default function Rx({ note, setNote, alarm }) {
  const id = useId(), n = note && typeof note === 'object' ? note : {}, set = (eye, more) => setNote({ ...n, [eye]: { ...n[eye], ...more } });
  return (
    <div className="rx" role="group" aria-label="Your prescription">
      <p className="quiet">Copy the numbers from the paper your optician gave you. OD is your right eye, OS your left.</p>
      {[['right', 'Right eye', 'OD'], ['left', 'Left eye', 'OS']].map(([key, name, code]) => { const e = n[key] || {}, no = id + key; return (
        <fieldset key={key} className="rx-eye"><legend><Dial axis={e.cyl ? e.axis : undefined} />{name} <span>{code}</span></legend>
          <div className="field"><label htmlFor={no + 's'}>Sphere</label><select id={no + 's'} value={e.sph ?? ''} onChange={x => set(key, { sph: num(x.target.value) })}><option value="">Pick</option>{SPH.map(v => <option key={v} value={v}>{signed(v)}</option>)}</select></div>
          <div className="field"><label htmlFor={no + 'c'}>Cylinder</label><select id={no + 'c'} value={e.cyl ?? ''} onChange={x => set(key, { cyl: num(x.target.value) })}><option value="">Pick</option>{CYL.map(v => <option key={v} value={v}>{v ? signed(v) : 'None'}</option>)}</select></div>
          <div className="field"><label htmlFor={no + 'a'}>Axis</label><input id={no + 'a'} type="text" inputMode="numeric" maxLength="3" disabled={!e.cyl} value={e.cyl ? e.axis ?? '' : ''} placeholder={e.cyl ? '1 to 180' : 'None'} onChange={x => { const v = x.target.value.replace(/\D/g, ''); set(key, { axis: v === '' ? undefined : Number(v) }); }} autoComplete="off" /></div>
        </fieldset>); })}
      <div className="rx-pd field"><label htmlFor={id + 'pd'}>Between your eyes (PD)</label><select id={id + 'pd'} value={n.pd ?? ''} onChange={x => setNote({ ...n, pd: num(x.target.value) })}><option value="">Pick</option>{PD.map(v => <option key={v} value={v}>{v} mm</option>)}</select></div>
      {alarm && <p className="field-error" role="alert">{alarm}</p>}
    </div>
  );
}

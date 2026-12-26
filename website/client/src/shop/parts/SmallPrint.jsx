import { useState } from 'react';
import { money } from '../../core/format.js';
import { Link } from '../../core/router.jsx';
import { useStore } from '../../core/store.jsx';
import Loupe from './Loupe.jsx';

/** Every shop has small print. Here you get a lens for it, or one button that makes it all large. */
export default function SmallPrint() {
  const { store } = useStore(), [big, setBig] = useState(false), s = store?.settings, wait = '\u2026';
  const facts = [
    ['Delivery', `To every city in Egypt for ${s ? money(s.deliveryFee) : wait}${s?.freeDeliveryFrom ? `, and free from ${money(s.freeDeliveryFrom)}` : ''}. Pay the driver in cash, or pay by card when you order.`],
    ['Widths', 'Most pairs come in three widths. The page of each pair gives you its numbers in millimetres, so you can hold a ruler to the pair you wear now.'],
    ['Prescriptions', 'Type in the numbers from your optician when you order. We grind from -12 to +8, with or without a cylinder.'],
    ['Changed your mind?', 'You can cancel an order yourself in your account, until we start packing it.'],
    ['Your photo', 'When you try pairs on, your picture stays on your phone or computer. We never receive it.'],
    ['The truth', 'This shop is a class project. No glasses are made, no card is charged, and nobody will ring your bell.'],
  ];
  const text = <div className="print-cols">{facts.map(([name, body]) => <p key={name}><b>{name}</b> {body}</p>)}</div>;
  return (
    <section className="print wrap" aria-labelledby="print-title">
      <h2 id="print-title">The small print. Bring a lens.</h2>
      {big ? <div className="print-big">{text}</div> : <Loupe className="print-small" zoom={2.5} size={230} from={[.22, .5]}>{text}</Loupe>}
      <div className="head-row"><p className="lead">If your arms are getting too short for this, <Link className="link" to="/frames?category=readers">the readers</Link> are ready to use, from +1.0 to +3.0.</p><button type="button" className="btn btn-small" onClick={() => setBig(!big)}>{big ? 'Make it small again' : 'Or make it all bigger'}</button></div>
    </section>
  );
}

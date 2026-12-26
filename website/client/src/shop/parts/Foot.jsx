import { money } from '../../core/format.js';
import { Link } from '../../core/router.jsx';
import { useStore } from '../../core/store.jsx';

const Line = ({ size, no, children }) => <div className={'chart-' + size}><div>{children}</div><span className="chart-no" aria-hidden="true">{no}</span></div>;

/** The last thing on every page: an eye chart. The numbers on the right are the ones a real chart has. */
export default function Foot() {
  const { store, me } = useStore(), s = store?.settings;
  return (
    <footer className="foot dark"><div className="wrap chart">
      <Line size="big" no="0.1"><span aria-hidden="true">SEE</span></Line>
      <Line size="two" no="0.2"><span aria-hidden="true">YOU SOON</span></Line>
      <Line size="three" no="0.3"><Link to="/frames">Frames</Link><Link to="/frames?category=sun">Sun</Link><Link to="/frames?category=readers">Readers</Link><Link to="/try-on">Try them on</Link></Line>
      <Line size="four" no="0.5"><Link to="/eye-test">Eye test</Link><Link to="/track">Track an order</Link><Link to={me ? (me.role === 'customer' ? '/account' : '/admin') : '/sign-in'}>{me ? (me.role === 'customer' ? 'Your account' : 'Admin') : 'Sign in'}</Link><Link to="/about">About and credits</Link></Line>
      <Line size="five" no="0.7"><p>{s ? `Delivered to every city in Egypt for ${money(s.deliveryFee)}${s.freeDeliveryFrom ? `, free from ${money(s.freeDeliveryFrom)}` : ''}.` : '\u00a0'}</p></Line>
      <Line size="six" no="0.8"><p>100% class project. Nothing here is really sold.</p></Line>
      <Line size="seven" no="1.0"><p>If you can read this line from across the room, you do not need us.</p></Line>
    </div></footer>
  );
}

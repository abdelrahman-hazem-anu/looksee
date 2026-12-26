// The lens room: a black dock at the bottom of the screen. A lens lies over the open page and glides to the one you point at.
import { useEffect, useRef, useState } from 'react';
import marks from '../admin/marks.js';
import { WORDS } from '../admin/ui.jsx';
import { Icon, icons } from '../common/bits.jsx';
import { Sheet } from '../core/dialog.jsx';
import { num } from '../core/format.js';
import { Link, useRoute } from '../core/router.jsx';
import Logo from '../shop/parts/Logo.jsx';

const Item = ({ n, current, ...rest }) => (
  <Link to={n.to} aria-current={n.key === current ? 'page' : undefined} {...rest}><Icon d={marks[n.key]} /><span>{n.label}</span>{n.badge > 0 && <b className="lab-badge" data-loud={n.key === 'orders' ? '' : undefined}>{num(n.badge)}<span className="a-sr">{n.key === 'orders' ? ' new' : ' low'}</span></b>}</Link>
);

export default function Shell({ me, nav, current, onLogout, children }) {
  const [more, setMore] = useState(false), { path } = useRoute(), dock = useRef(null), thumb = nav.filter(n => ['home', 'orders', 'stock', 'products'].includes(n.key));
  useEffect(() => { setMore(false); }, [path]);
  useEffect(() => {
    const el = dock.current, rest = on => { on ||= el.querySelector('[aria-current=page]'); el.toggleAttribute('data-lens', !!on); if (on) { el.style.setProperty('--x', on.offsetLeft + 'px'); el.style.setProperty('--w', on.offsetWidth + 'px'); } }, over = e => { if (e.pointerType === 'mouse') rest(e.target.closest('a')); }, out = () => rest();
    rest(); const watch = new ResizeObserver(() => rest()); watch.observe(el); el.addEventListener('pointerover', over); el.addEventListener('pointerleave', out);
    return () => { watch.disconnect(); el.removeEventListener('pointerover', over); el.removeEventListener('pointerleave', out); };
  }, [current, nav.length]);
  const person = <Link to="/admin/me" className="lab-who" aria-current={current === 'me' ? 'page' : undefined}><b>{me.first_name}<i> {me.last_name}</i></b> <span>{WORDS[me.role]}</span></Link>;
  return (
    <div className="lab">
      <header className="lab-top"><Link to="/admin" className="lab-mark" aria-label="Looksee, lens room"><Logo /><span>Lens room</span></Link><div className="lab-me">{person}<Link to="/" className="lab-small">See the shop</Link><button type="button" className="lab-small" onClick={onLogout}>Sign out</button></div></header>
      {children}
      <nav ref={dock} className="lab-dock" aria-label="Admin">{nav.map(n => <Item key={n.key} n={n} current={current} data-thumb={thumb.includes(n) ? '' : undefined} />)}<button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" data-on={thumb.some(n => n.key === current) ? undefined : ''}><Icon d={marks.more} /><span>More</span></button></nav>
      <Sheet open={more} onClose={() => setMore(false)} label="Every page" className="lab-more">
        <div className="lab-more-head">{person}<button type="button" className="a-close" onClick={() => setMore(false)} aria-label="Close"><Icon d={icons.close} /></button></div>
        <nav aria-label="Every page">{nav.map(n => <Item key={n.key} n={n} current={current} onClick={() => setMore(false)} />)}</nav>
        <div className="lab-more-foot"><Link to="/" className="a-btn">See the shop</Link><button type="button" className="a-btn" onClick={onLogout}>Sign out</button></div>
      </Sheet>
    </div>
  );
}

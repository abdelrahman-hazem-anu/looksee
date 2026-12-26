import { useEffect, useRef, useState } from 'react';
import { Sheet } from '../../core/dialog.jsx';
import { Link, useRoute } from '../../core/router.jsx';
import { useStore } from '../../core/store.jsx';
import Logo from './Logo.jsx';

const links = [['/frames', 'Frames'], ['/frames?category=sun', 'Sun'], ['/frames?category=readers', 'Readers'], ['/try-on', 'Try them on'], ['/eye-test', 'Eye test']];
const SIZES = [4.1, 3.3, 2.7, 2.2, 1.8, 1.45, 1.2, 1.05];

/** Buttons and page changes open like an iris where the pointer is, so its place is kept on the page. */
function useIris() {
  useEffect(() => {
    let last; const root = document.documentElement;
    const over = e => { const b = e.target.closest?.('.btn, .bridge a, .rim-tools > *'); if (!b || b === last) { if (!b) last = null; return; } last = b; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); };
    const down = e => { root.style.setProperty('--tap-x', e.clientX + 'px'); root.style.setProperty('--tap-y', e.clientY + 'px'); };
    // Pressing Enter on a link opens the page from the middle of that link.
    const key = e => { if (e.key !== 'Enter' || !document.activeElement || document.activeElement === document.body) return; const r = document.activeElement.getBoundingClientRect(); root.style.setProperty('--tap-x', r.left + r.width / 2 + 'px'); root.style.setProperty('--tap-y', r.top + r.height / 2 + 'px'); };
    addEventListener('pointerover', over, { passive: true }); addEventListener('pointerdown', down, { passive: true, capture: true }); addEventListener('keydown', key, true);
    return () => { removeEventListener('pointerover', over); removeEventListener('pointerdown', down, true); removeEventListener('keydown', key, true); };
  }, []);
}

export default function Bar() {
  const { bag, me, store } = useStore(), { path, search } = useRoute(), news = store ? store.settings.announcement : '\u00a0';
  const [away, setAway] = useState(false), [menu, setMenu] = useState(false), [bump, setBump] = useState(false), before = useRef(bag.count);
  useIris();
  // Down the page the bar steps aside, back up it returns.
  useEffect(() => { let last = scrollY; const f = () => { const y = scrollY; if (Math.abs(y - last) < 8) return; setAway(y > last && y > 160); last = y; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { setAway(false); setMenu(false); }, [path]);
  useEffect(() => { const more = bag.count > before.current; before.current = bag.count; if (!more) return; setBump(true); setAway(false); const t = setTimeout(() => setBump(false), 900); return () => clearTimeout(t); }, [bag.count]);
  const account = me ? [me.role === 'customer' ? '/account' : '/admin', me.role === 'customer' ? 'Account' : 'Admin'] : ['/sign-in', 'Sign in'];
  // Sun and Readers are parts of the same page, so the mark follows the part that is open.
  const here = to => path === '/frames' && to.startsWith('/frames') ? ((new URLSearchParams(search).get('category') || '') === (new URLSearchParams(to.split('?')[1]).get('category') || '') ? 'page' : undefined) : path === to ? 'page' : undefined;
  return (
    <>
      <a className="skip" href="#main">Skip to the page</a>
      <header className="bar" data-away={away ? '' : undefined}>
        {news && <p className="notice">{news}</p>}
        <div className="specs-bar">
          <Link to="/" className="rim rim-logo" aria-label="Looksee, front page"><Logo /></Link>
          <nav className="bridge" aria-label="Main">{links.map(([to, text]) => <Link key={to} to={to} aria-current={here(to)}>{text}</Link>)}</nav>
          <div className="rim rim-tools">
            <Link to={account[0]} className="on-wide">{account[1]}</Link>
            <button type="button" className="bag-btn" data-full={bag.count ? '' : undefined} data-bump={bump ? '' : undefined} onClick={() => bag.setOpen(true)} aria-label={`Bag, ${bag.count} ${bag.count === 1 ? 'pair' : 'pairs'}`}>Bag <b>{bag.count}</b></button>
            <button type="button" className="menu-btn" onClick={() => setMenu(true)} aria-haspopup="dialog">Menu</button>
          </div>
        </div>
      </header>
      <div className="iris" aria-hidden="true" />
      <Sheet open={menu} onClose={() => setMenu(false)} label="Menu" className="menu">
        <div className="menu-in">
          <div className="menu-top"><Logo /><button type="button" className="btn btn-small" onClick={() => setMenu(false)}>Close</button></div>
          <nav aria-label="Menu">{[...links, account, ['/track', 'Track an order'], ['/about', 'About and credits']].map(([to, text], i) => <Link key={to} to={to} aria-current={here(to)} style={{ '--i': i, fontSize: `min(${SIZES[i]}rem, ${SIZES[i] * 4}vw)` }} onClick={() => setMenu(false)}>{text}</Link>)}</nav>
        </div>
      </Sheet>
    </>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Price, SaveButton, Trouble } from '../../common/bits.jsx';
import ExtraPicker, { askForWords, chosen, missing } from '../../common/Extras.jsx';
import { money } from '../../core/format.js';
import { calm, useSeen } from '../../core/motion.js';
import { srcOf } from '../../core/pictures.js';
import { Link, useRoute, useTitle } from '../../core/router.jsx';
import { useLoad, useStore } from '../../core/store.jsx';
import { drawn, kindOf, turnOf } from '../find.js';
import { isStrength, measures } from '../fit.js';
import Card from '../parts/Card.jsx';
import Measures from '../parts/Measures.jsx';
import Rx, { rxGap, rxNote } from '../parts/Rx.jsx';
import Stage from '../parts/Stage.jsx';
import NotFound from './NotFound.jsx';

let known = '';                                                  // the width you chose last, for the next pair
export default function Frame({ slug }) {
  const { query, go } = useRoute(), { bag, store, me } = useStore(), { data, error, reload } = useLoad('/products/' + slug), list = useLoad('/products');
  // The list already knows the name, price and picture, so the page has something to show before the details arrive.
  const p = data?.product || list.data?.items.find(x => x.slug === slug), full = !!data;
  const [size, setSize] = useState(known), [extras, setExtras] = useState({}), [ask, setAsk] = useState(''), [noWords, setNoWords] = useState(''), [alarm, setAlarm] = useState(''), [flat, setFlat] = useState(false), sizes = useRef(null), panel = useRef(null), [buy, buySeen] = useSeen({ margin: '-60px 0px 0px 0px' });
  const colour = p && (p.colours.find(c => c.name === query.get('colour')) || p.colours[0]);
  const variants = useMemo(() => (data?.product.variants || []).filter(v => v.colour === colour?.name), [data, colour?.name]), variant = variants.find(v => v.size === size && v.stock > 0);
  useTitle(p && `${p.name}, Looksee`, p?.short);
  useEffect(() => { setExtras({}); setAsk(''); setAlarm(''); setNoWords(''); setFlat(false); }, [slug]);
  if (error?.status === 404) return <NotFound what="That pair is not in the shop." />;
  if (error && !p) return <main id="main" className="page"><Trouble error={error} retry={reload} /></main>;
  if (!p) return <main id="main" className="frame" aria-busy="true"><div className="frame-top"><div className="stage" /><div className="frame-buy dark" /></div></main>;

  const looks = p.model?.looks, front = colour?.image || p.image, photo = turnOf(front) || front, look = looks && colour && (looks[colour.name] || Object.values(looks)[0]), picked = chosen(p.extras || [], extras), total = p.price + picked.reduce((n, e) => n + e.price, 0), strengths = p.sizes.some(s => isStrength(s.size)), fit = measures(p.model, variant?.size || size);
  const pick = s => { setSize(s); setAsk(''); if (!isStrength(s)) known = s; };
  const rx = picked.find(e => p.extras.find(x => x.id === e.id).needs === 'rx');
  const add = () => {
    if (!variant) { setAsk(size && variants.some(v => v.size === size) ? `${isStrength(size) ? 'Strength ' + size : size} is sold out in this colour. Pick another one.` : strengths ? 'Pick your strength first.' : 'Pick a width first.'); sizes.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); sizes.current?.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); return; }
    const gap = rx ? rxGap(rx.note) : ''; if (gap) { setAlarm(gap); panel.current?.querySelector('.rx')?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); return; }
    const text = missing(p.extras, extras); setNoWords(text); if (text) { askForWords(); return; }
    bag.add({ variantId: variant.id, qty: 1, extras: picked.map(e => e === rx ? { ...e, note: rxNote(e.note) } : e), slug: p.slug, name: p.name, image: colour.image || p.image, colour: colour.name, size: variant.size, price: p.price, was: p.was }); setAsk(''); bag.setOpen(true);
  };
  const team = me && me.role !== 'customer', sold = full && !variants.some(v => v.stock > 0), label = sold ? 'Sold out in this colour' : `Add to bag${variant ? ', ' + money(total) : ''}`;
  const worn = drawn(p.image) ? srcOf(`/pairs/${p.slug}-worn.webp`) : null, more = full ? p.images.filter(i => !drawn(i.file)) : [];
  return (
    <main id="main" className="frame">
      <div className="frame-top">
        {look && !flat ? <Stage key={slug} product={p} look={look} scale={fit?.scale || 1} photo={photo} alt={p.imageAlt} onFail={() => setFlat(true)} />
          : <div className="stage" data-flat="">{photo && <img className="stage-photo" src={photo} alt={p.imageAlt} width="1000" height="667" />}</div>}
        <div className="frame-buy dark" ref={panel}>
          <div className="frame-title"><h1>{p.name}</h1><div className="frame-price"><Price price={p.price} was={p.was} /><span className="quiet">{kindOf(p)}</span></div><p className="lead">{p.short}</p></div>
          {p.colours.length > 1 && <fieldset className="pick-group"><legend>Colour</legend><div className="pills">{p.colours.map(c => <button key={c.name} type="button" className="pill" aria-pressed={c.name === colour.name} onClick={() => go(`/frames/${slug}?colour=${encodeURIComponent(c.name)}`, { replace: true, keep: true })}><i style={{ background: c.hex }} />{c.name}</button>)}</div></fieldset>}
          <fieldset className="pick-group" ref={sizes}><legend>{strengths ? 'Strength' : 'Width'}</legend>
            <div className="pills even">{(full ? variants : p.sizes).map(v => { const n = measures(p.model, v.size); return <button key={v.size} type="button" className="pill" aria-pressed={v.size === size && v.stock > 0} disabled={full && !v.stock} aria-label={`${strengths ? 'Strength ' + v.size : v.size + (n ? `, ${n.wide} millimetres` : '')}${full && !v.stock ? ', sold out' : ''}`} onClick={() => pick(v.size)}>{v.size}{!strengths && n && <small className="num">{n.wide} mm</small>}</button>; })}</div>
            <p className="frame-note" role="status">{ask ? <span className="field-error">{ask}</span> : variant && variant.stock <= 3 ? `Only ${variant.stock} left.` : strengths ? 'As a rough guide: +1.0 at 43, +2.0 at 52, +3.0 after 60. Your optician knows better.' : 'Measure the pair you wear now from hinge to hinge.'}</p>
          </fieldset>
          {full && <ExtraPicker wrong={noWords} extras={p.extras} value={extras} onChange={v => { setExtras(v); setAlarm(''); setNoWords(''); }} title="" renderNote={(e, note, setNote) => <Rx note={note} setNote={setNote} alarm={alarm} />} />}
          <div className="frame-go" ref={buy}>{team ? <p className="quiet">You are signed in as part of the team, so the bag is switched off.</p> : <button type="button" className="btn btn-main" disabled={!full || sold} onClick={add}>{label}</button>}{look && <Link className="btn" to={`/try-on?frame=${slug}&colour=${encodeURIComponent(colour.name)}`}>Try it on</Link>}<SaveButton product={p} withText /></div>
          {store && <p className="quiet">{store.settings.freeDeliveryFrom && p.price >= store.settings.freeDeliveryFrom ? 'Delivery is free for this pair.' : `Delivery is ${money(store.settings.deliveryFee)} to any city in Egypt.`}</p>}
        </div>
      </div>
      <div className="wrap frame-rest">
        {full && <section className="frame-facts"><div className="frame-worn">{worn && <img src={worn} alt={`A dark grey head wearing ${p.name}`} width="1000" height="1000" loading="lazy" onError={e => { e.currentTarget.parentElement.hidden = true; }} />}</div><div><h2>{p.specs[0]?.value || p.name}</h2><p className="lead">{p.description}</p><dl className="specs">{p.specs.slice(1).map(s => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl></div></section>}
        {more.length > 0 && <section className="frame-more" aria-label={`More photos of ${p.name}`}>{more.map(i => <img key={i.file} src={i.file} alt={i.alt || p.name} loading="lazy" width="800" height="800" />)}</section>}
        {fit && <Measures product={p} size={variant?.size || size} />}
        {!!data?.related.length && <section className="frame-related"><div className="head-row"><h2>Same eyes, other pairs</h2><Link className="link" to={'/frames?category=' + p.category}>All of {p.categoryName}</Link></div><div className="cards">{data.related.map((r, i) => <Card key={r.id} product={r} index={i} />)}</div></section>}
      </div>
      {!team && full && !sold && <div className="buy-bar dark" data-on={buySeen ? undefined : ''} inert={buySeen ? '' : undefined}><span><b>{p.name}</b><span className="num">{variant ? variant.size + ', ' : ''}{money(total)}</span></span><button type="button" className="btn btn-main btn-small" onClick={add}>{variant ? 'Add to bag' : strengths ? 'Pick a strength' : 'Pick a width'}</button></div>}
    </main>
  );
}

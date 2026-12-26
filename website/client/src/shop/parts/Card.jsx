import { useState } from 'react';
import { Price, SaveButton } from '../../common/bits.jsx';
import { Link } from '../../core/router.jsx';
import { preload } from '../../core/store.jsx';
import { carried, carry } from '../carry.js';
import { kindOf, turnOf } from '../find.js';

/** A pair standing on the page. Point at it and you see it half turned. */
export default function Card({ product: p, index = 0, eager }) {
  const [at, setAt] = useState(0), colour = p.colours[at] || p.colours[0], image = colour?.image || p.image, turn = turnOf(image);
  const to = `/frames/${p.slug}${at ? '?colour=' + encodeURIComponent(colour.name) : ''}`;
  return (
    <article className="card" style={{ '--i': index }}>
      <Link to={to} className="card-link" onClick={e => carry(p.slug, e.currentTarget.querySelector('.card-pic'))} onPointerEnter={() => preload('/products/' + p.slug)} onFocus={() => preload('/products/' + p.slug)}>
        <span className="card-pic" data-turns={turn ? '' : undefined} data-plain={turn ? undefined : ''} style={carried.slug === p.slug ? { viewTransitionName: 'pair' } : undefined} data-carries={carried.slug === p.slug ? '' : undefined}>
          {image && <img src={image} alt={p.imageAlt} width="1000" height="667" loading={eager ? 'eager' : 'lazy'} />}
          {turn && <img className="card-turn" src={turn} alt="" width="1000" height="667" loading="lazy" />}
        </span>
        <span className="card-text"><span className="card-name">{p.name}</span>{p.stock > 0 ? <Price price={p.price} was={p.was} /> : <span className="price">Sold out</span>}<span className="card-kind">{kindOf(p)}</span></span>
      </Link>
      {p.isNew && <span className="card-new">New</span>}
      <SaveButton product={p} />
      {p.colours.length > 1 && <div className="dots" role="group" aria-label={`Colours of ${p.name}`}>{p.colours.map((c, i) => <button key={c.name} type="button" aria-pressed={i === at} aria-label={c.name} title={c.name} onClick={() => setAt(i)}><i style={{ background: c.hex }} /></button>)}</div>}
    </article>
  );
}

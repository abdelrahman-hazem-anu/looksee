import { useMemo, useState } from 'react';
import { srcOf } from '../../core/pictures.js';
import { Link } from '../../core/router.jsx';
import { drawn } from '../find.js';

const FIRST = ['moon', 'hoop', 'boom', 'cocoon', 'voodoo', 'honeymoon'];
/** One head, six pairs. The picture is a big round lens in the black band. */
export default function TryTeaser({ items }) {
  const pairs = useMemo(() => FIRST.map(s => items.find(p => p.slug === s && drawn(p.image))).filter(Boolean), [items]), [at, setAt] = useState(0), p = pairs[at] || pairs[0];
  if (!p) return null;
  return (
    <section className="teaser dark" aria-labelledby="teaser-title"><div className="wrap">
      <div className="teaser-lens"><img key={p.slug} src={srcOf(`/pairs/${p.slug}-worn.webp`)} alt={`A dark grey head wearing ${p.name}`} width="1000" height="1000" loading="lazy" /></div>
      <div className="teaser-text">
        <h2 id="teaser-title">Try them on your own face.</h2>
        <p className="lead">Use a photo, or take one with your camera. The picture stays on your device: it is never sent to us.</p>
        <div className="teaser-pick" role="group" aria-label="Pairs on the head">{pairs.map((x, i) => <button key={x.slug} type="button" aria-pressed={i === at} aria-label={x.name} title={x.name} onClick={() => setAt(i)}><img src={x.image} alt="" width="150" height="100" loading="lazy" /></button>)}</div>
        <div className="row"><Link className="btn btn-main" to={'/try-on?frame=' + p.slug}>Try {p.name} on</Link></div>
      </div>
    </div></section>
  );
}

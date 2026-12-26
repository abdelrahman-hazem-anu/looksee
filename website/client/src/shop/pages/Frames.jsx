import { useEffect, useMemo, useState } from 'react';
import { Icon, icons, Trouble } from '../../common/bits.jsx';
import { qs } from '../../core/api.js';
import { Sheet } from '../../core/dialog.jsx';
import { plural } from '../../core/format.js';
import { useMedia } from '../../core/motion.js';
import { Link, useRoute, useTitle } from '../../core/router.jsx';
import { useLoad, useStore } from '../../core/store.jsx';
import { countWith, families, find, isFiltered, MADE, readFilters, shapesOf } from '../find.js';
import Card from '../parts/Card.jsx';
import ShapeIcon from '../parts/ShapeIcon.jsx';

const WHO = [['', 'For everyone'], ['women', 'For women'], ['men', 'For men']], SORTS = [['', 'Our order'], ['new', 'Newest'], ['price-asc', 'Price, low to high'], ['price-desc', 'Price, high to low'], ['name', 'Name']], WIDTHS = ['Narrow', 'Medium', 'Wide'];
const flip = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];

function Pills({ legend, name, options, items, f, set }) {
  return <fieldset className="pick-group"><legend>{legend}</legend><div className="pills">{options.map(([id, text]) => { const n = countWith(items, f, name, id), on = f[name].includes(id); return <button key={id} type="button" className="pill" aria-pressed={on} disabled={!n && !on} aria-label={`${text}, ${plural(n, 'pair')}`} onClick={() => set({ [name]: flip(f[name], id) })}>{text}</button>; })}</div></fieldset>;
}
function Search({ f, set }) {
  const [q, setQ] = useState(f.q);
  useEffect(() => { setQ(f.q); }, [f.q]);
  useEffect(() => { if (q === f.q) return; const t = setTimeout(() => set({ q }), 220); return () => clearTimeout(t); }, [q, f]); // eslint-disable-line
  return <label className="look-for"><span className="sr">Search</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search" autoComplete="off" /></label>;
}
/** The same choices twice: in a row on a wide screen, and under each other in a panel on a small one. */
function Filters({ items, f, set }) {
  const colours = useMemo(() => families(items), [items]), strengths = f.category === 'readers', sizes = useMemo(() => [...new Set(items.filter(p => p.category === 'readers').flatMap(p => p.sizes.map(s => s.size)))].sort(), [items]);
  return (
    <div className="filters">
      <Pills legend="Made of" name="made" options={Object.entries(MADE).filter(([id]) => id !== 'mask')} items={items} f={f} set={set} />
      {strengths ? <Pills legend="Strength" name="size" options={sizes.map(s => [s, s])} items={items} f={f} set={set} /> : <Pills legend="Width" name="size" options={WIDTHS.map(s => [s, s])} items={items} f={f} set={set} />}
      <fieldset className="pick-group"><legend>Colour</legend><div className="dots">{colours.map(c => { const n = countWith(items, f, 'colour', c.name), on = f.colour.includes(c.name); return <button key={c.name} type="button" aria-pressed={on} disabled={!n && !on} title={c.name} aria-label={`${c.name}, ${plural(n, 'pair')}`} onClick={() => set({ colour: flip(f.colour, c.name) })}><i style={{ background: c.hex }} /></button>; })}</div></fieldset>
      <label className="pick"><span className="sr">For</span><select value={f.who} onChange={e => set({ who: e.target.value })}>{WHO.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label className="tick"><input type="checkbox" checked={f.sale} onChange={() => set({ sale: !f.sale })} /><span>Lower prices</span></label>
    </div>
  );
}

export default function Frames() {
  const { query, go } = useRoute(), { store } = useStore(), { data, error, reload } = useLoad('/products'), wide = useMedia('(min-width: 1100px)'), [sheet, setSheet] = useState(false);
  const f = useMemo(() => readFilters(query), [query]), all = data?.items || [], items = useMemo(() => find([...(data?.items || [])], f), [data, f]), shapes = useMemo(() => shapesOf(data?.items || []), [data]);
  const cat = store?.categories.find(c => c.slug === f.category);
  const url = next => { const { category, q, who, shape, made, colour, size, sale, sort } = { ...f, ...next }; return '/frames' + qs({ category, q, who, shape, made, colour, size, sale, sort }); };
  const set = next => go(url(next), { replace: true, keep: true }), clear = () => set({ q: '', who: '', shape: [], made: [], colour: [], size: [], sale: false });
  useTitle(`${cat ? cat.name : 'All frames'}, Looksee`, cat ? cat.blurb : 'Every pair in the shop: glasses, sunglasses and readers.');
  const used = f.shape.length + f.made.length + f.colour.length + f.size.length + (f.who ? 1 : 0) + (f.sale ? 1 : 0) + (f.q ? 1 : 0), filters = <Filters items={all} f={f} set={set} />;
  // A strength means nothing for sunglasses, and a width nothing for readers.
  const into = slug => url({ category: slug, size: (slug === 'readers') === (f.category === 'readers') ? f.size : [] });
  return (
    <main id="main" className="page frames">
      <header className="frames-head">
        <div key={f.category} className="frames-title"><h1>{cat ? cat.name : 'All frames'}</h1><p className="lead">{cat ? cat.blurb : 'All drawn to the same scale, so a big pair looks big.'}</p></div>
        <nav className="pills" aria-label="Kinds of glasses">{[{ slug: '', name: 'All' }, ...(store?.categories || [])].map(c => <Link key={c.slug} className="pill" to={into(c.slug)} replace keep aria-current={c.slug === f.category ? 'page' : undefined}>{c.name}</Link>)}</nav>
      </header>
      <div className="shape-strip" role="group" aria-label="Shape">{shapes.map(s => { const n = countWith(all, f, 'shape', s.id), on = f.shape.includes(s.id); return <button key={s.id} type="button" aria-pressed={on} disabled={!n && !on} aria-label={`${s.name}, ${plural(n, 'pair')}`} onClick={() => set({ shape: flip(f.shape, s.id) })}><ShapeIcon model={all.find(p => p.model?.shape === s.id).model} /><span>{s.name}</span></button>; })}</div>
      {wide && filters}
      <div className="frames-bar">
        {!wide && <button type="button" className="btn btn-small" onClick={() => setSheet(true)}>Filter{used > 0 && ` (${used})`}</button>}
        <div className="frames-count"><p aria-live="polite">{data ? plural(items.length, 'pair') : 'Loading'}</p>{isFiltered(f) && <button type="button" className="btn-plain" onClick={clear}>Clear</button>}</div>
        {wide && <Search f={f} set={set} />}
        <label className="pick sort"><span className="sr">Sort by</span><select value={f.sort} onChange={e => set({ sort: e.target.value })}>{SORTS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      </div>
      {error ? <Trouble error={error} retry={reload} /> : !data ? <div className="cards" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="card card-wait"><span className="card-pic" /></div>)}</div>
        : items.length ? <div className="cards cards-all">{items.map((p, i) => <Card key={p.id} product={p} index={Math.min(i, 9)} eager={i < 3} />)}</div>
          : <div className="nothing"><p className="lead">We squinted, but no pair matches all of that. Try one filter less.</p><button type="button" className="btn btn-main" onClick={clear}>Clear the filters</button></div>}
      {!wide && <Sheet open={sheet} onClose={() => setSheet(false)} label="Filters" className="low-sheet"><div className="low-in"><div className="bag-head"><h2>Filter</h2><button type="button" className="close" onClick={() => setSheet(false)} aria-label="Close the filters"><Icon d={icons.close} /></button></div><Search f={f} set={set} />{filters}<button type="button" className="btn btn-main" onClick={() => setSheet(false)}>Show {plural(items.length, 'pair')}</button></div></Sheet>}
    </main>
  );
}

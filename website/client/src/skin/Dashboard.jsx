// The lens room's overview. Today's two big numbers look at you through a pair of glasses, every day of sales is a ring, and the best sellers are an eye chart.
import { useMemo, useState } from 'react';
import { Bars, busiest, Change, Chart, Heat, Plot, RangeTabs, useBox, useDash, useOpen } from '../admin/charts.jsx';
import { Act, Empty, Page, Status, Thumb, useAdmin, useList } from '../admin/ui.jsx';
import { Trouble } from '../common/bits.jsx';
import { post } from '../core/api.js';
import { ago, date, dateShort, money, num, plural } from '../core/format.js';
import { clamp } from '../core/motion.js';
import { Link } from '../core/router.jsx';
import { useStore } from '../core/store.jsx';

const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const share = n => (n * 100).toFixed(n * 100 < 10 ? 1 : 0) + '%';

/** Every point is a ring on a stem. The dash is where the same day stood in the period before. The one you point at stays in focus. */
function rings({ points, x, y, step, at, bottom }) {
  const r = clamp(step * .29, 2.6, 8), ring = (p, i, big) => <g key={p.key}><path d={`M${x(i)} ${bottom}V${Math.min(bottom, y(p.value) + r * big)}`} /><circle cx={x(i)} cy={y(p.value)} r={r * big} /></g>;
  return <>
    <g className="see-then">{points.some(p => p.before) && points.map((p, i) => <path key={p.key} d={`M${x(i) - Math.max(2.5, step * .36)} ${y(p.before)}h${Math.max(5, step * .72)}`} />)}</g>
    <g className="see-now" style={{ '--w': clamp(r * .5, 1.6, 3.6) }} data-soft={at >= 0 ? '' : undefined}>{points.map((p, i) => ring(p, i, 1))}</g>
    {at >= 0 && points[at] && <g className="see-now see-at" style={{ '--w': 4 }}>{ring(points[at], at, Math.max(1.35, 7 / r))}</g>}
  </>;
}

/** One dot for every pair in every size, stacked by how many are left. Those that run low are violet; the ones that sell best sit at the bottom. */
function Shelf() {
  const { data, error, reload } = useList('/admin/stock'), [box, w] = useBox(), [at, setAt] = useState(-1), open = useOpen(), small = w < 620, side = small ? 12 : 24;
  const low = v => v.stock <= v.lowAt, name = v => `${v.name}, ${v.colour.toLowerCase()}, ${v.size.toLowerCase()}`;
  const { dots, most, r, tall } = useMemo(() => {
    const items = data?.items || []; if (w < 60 || !items.length) return { dots: [], most: 1, r: 6, tall: 200 };
    const most = Math.min(small ? 20 : 30, Math.max(10, ...items.map(v => v.stock))), piles = Array.from({ length: most + 1 }, () => []); for (const v of items) piles[Math.min(most, v.stock)].push(v);
    const step = (w - side * 2) / (most + 1), high = Math.max(...piles.map(p => p.length)); let r = 8.5, per = 1, d = 0;
    for (; r > 2.5; r -= .5) { d = r * 2 + 2; per = Math.max(1, Math.floor((step - 5) / d)); if (r * 2 < step - 2 && Math.ceil(high / per) * d <= 190) break; }
    const tall = Math.max(140, Math.ceil(high / per) * d + 58);
    return { most, r, tall, dots: piles.flatMap((p, n) => p.sort((a, z) => z.sold30 - a.sold30 || a.variantId - z.variantId).map((v, i) => { const row = Math.min(per, p.length); return { v, x: side + step * (n + .5) + (i % per - (row - 1) / 2) * d, y: tall - 38 - r - Math.floor(i / per) * d }; })) };
  }, [data, w]);
  const now = dots[at], first = (data?.items || []).filter(low).sort((a, z) => z.sold30 - a.sold30 || a.stock - z.stock), says = v => `${v.stock ? num(v.stock) + ' left' : 'Sold out'}, ${num(v.sold30)} sold in 30 days`;
  const near = e => { const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = -1, far = Math.max(13, r * 2); dots.forEach((p, i) => { const f = Math.hypot(p.x - x, p.y - y); if (f < far) { far = f; best = i; } }); setAt(best); };
  const go = () => now && open('/admin/stock?q=' + encodeURIComponent(now.v.name)), key = e => { const to = { ArrowRight: Math.min(dots.length - 1, at + 1), ArrowLeft: Math.max(0, at - 1), Home: 0, End: dots.length - 1, Escape: -1 }[e.key]; if (to !== undefined) { e.preventDefault(); setAt(to); } else if (e.key === 'Enter') go(); };
  const step = (w - side * 2) / (most + 1), every = most > 20 ? 5 : small ? 4 : 2;
  return (
    <Chart className="dash-card dash-wide" title="Left on the shelf" note="Every dot is one pair in one size. The best sellers are at the bottom of each pile." extra={<ul className="dash-key"><li><i data-low="" />Running low</li><li><i data-fine="" />Enough</li></ul>} table={dots.length ? { columns: ['Pair', 'Left', 'Sold in 30 days'], rows: dots.map(({ v }) => [name(v), num(v.stock), num(v.sold30)]) } : undefined}>
      {error ? <Trouble error={error} retry={reload} /> : <>
        <div className="shelf" ref={box} style={{ height: tall }}>
          {dots.length > 0 && <svg width={w} height={tall} role="img" aria-label={`${dots.length} pairs and sizes by how many are left. ${first.length} are running low. Use the arrow keys to read each one, and Enter to open its stock.`} tabIndex={0} onKeyDown={key} onBlur={() => setAt(-1)} onPointerMove={near} onPointerDown={near} onPointerLeave={e => { if (e.pointerType === 'mouse') setAt(-1); }} onClick={go} style={{ cursor: now ? 'pointer' : 'default' }}>
            <path className="shelf-board" d={`M0 ${tall - 34}H${w}`} />
            <g className="a-axis">{Array.from({ length: most + 1 }, (_, n) => n % every === 0 && <text key={n} x={side + step * (n + .5)} y={tall - 10} textAnchor="middle">{n === most && dots.at(-1).v.stock > most ? n + '+' : n}</text>)}</g>
            <g className="shelf-dots" data-soft={now ? '' : undefined}>{dots.map(p => <circle key={p.v.variantId} cx={p.x} cy={p.y} r={p.v.stock ? r : Math.max(1.5, r - 1.2)} data-low={low(p.v) ? '' : undefined} data-out={p.v.stock ? undefined : ''} />)}</g>
            {now && <g className="shelf-dots"><circle className="shelf-at" cx={now.x} cy={now.y} r={r + 3.5} data-low={low(now.v) ? '' : undefined} /></g>}
          </svg>}
          {now && <div className="a-tip" role="status" style={{ left: clamp(now.x, 120, Math.max(120, w - 120)) }}><b>{name(now.v)}</b><span>{says(now.v)}</span></div>}
        </div>
        <p className="shelf-says">{!data ? '' : first.length ? <><b>Order first:</b> {first.slice(0, 3).map(name).join('; ')}. </> : 'Every pair has enough stock. '}<Link className="a-link" to="/admin/stock?view=low">Open the stock</Link></p></>}
    </Chart>
  );
}

/** The more a pair brings in, the bigger its name. The one you point at stays in focus, and its photo sits in the lens. */
function Sight({ products }) {
  const [on, setOn] = useState(-1), p = products[on] || products[0];
  return (
    <div className="sight" data-soft={on >= 0 ? '' : undefined}>
      <ol onPointerLeave={() => setOn(-1)}>{products.map((x, i) => <li key={x.id} style={{ '--n': i }} data-on={i === on ? '' : undefined}><Link to={'/admin/products/' + x.id} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(-1)}><b>{x.name}</b><span className="num">{num(x.units)} sold<small>, {money(x.revenue)}</small></span></Link></li>)}</ol>
      <div className="sight-lens" aria-hidden="true"><img key={p.id} src={p.image} alt="" width="420" height="280" /></div>
    </div>
  );
}

const Wide = ({ w }) => <svg className="wide-mark" viewBox="0 0 72 26" aria-hidden="true"><g transform={`translate(36 13) scale(${w} 1)`}><rect x="-32" y="-10" width="27" height="20" rx="10" /><rect x="5" y="-10" width="27" height="20" rx="10" /><path d="M-5 -2q5 -5 10 0" /></g></svg>;
const WIDTHS = [['Narrow', .74], ['Medium', .87], ['Wide', 1]];

export default function Dashboard({ me }) {
  const dash = useDash(), { say } = useStore(), { can, changed } = useAdmin(), d = dash.data;
  const head = { title: `${hello()}, ${me.first_name}`, actions: <RangeTabs value={dash.range} onChange={dash.setRange} /> };
  if (dash.error && !d) return <Page {...head}><Trouble error={dash.error} retry={dash.reload} /></Page>;
  if (!d) return <Page {...head}><div className="dash-wait" role="status"><span className="a-sr">Loading the numbers</span><i /><i /><i /></div></Page>;
  const { kpis: k, previous: b } = d, weekly = d.range === 365, full = s => weekly ? `Week of ${dateShort(s.day)}` : dateShort(s.day), sold = size => d.sizes.find(s => s.size === size)?.units || 0;
  const points = d.series.map((s, i) => ({ key: s.day, label: dateShort(s.day), value: s.revenue, orders: s.orders, before: d.previousSeries[i]?.revenue || 0, full: full(s), then: d.previousSeries[i] && full(d.previousSeries[i]) }));
  const strengths = d.sizes.filter(s => /^\+/.test(s.size)).sort((a, z) => Number(a.size) - Number(z.size)).map(s => ({ key: s.size, label: s.size, value: s.units })), steps = [['new', 'to pack'], ['packed', 'for the driver'], ['shipped', 'on the road']];
  const restock = async v => { await post('/admin/stock/' + v.variantId, { delta: 10, reason: 'restock' }); say(`10 more ${v.name}, ${v.size.toLowerCase()}.`); changed(); dash.reload(); };
  const before = <span className="a-small">than the {weekly ? 'year' : plural(d.range, 'day')} before</span>, lens = (name, value, unit, now, then) => <div className="eyes-lens" style={{ '--c': value.length }}><h2>{name}{unit && <span className="eyes-unit"> in {unit}</span>}</h2><p className="eyes-num num" key={value}>{unit && <small>{unit}</small>}{value}</p><Change now={now} before={then} /></div>;
  const small = (name, value, now, then, more) => <div><dt>{name}</dt><dd className="num">{value}</dd><Change now={now} before={then} {...more} /></div>;
  return (
    <Page {...head} className="dash" lead={<>{date(d.from)} to {date(d.to)}</>}>
      <ul className="dash-todo">{steps.map(([s, text]) => <li key={s}><Link to={'/admin/orders?status=' + s} data-some={d.status[s] ? '' : undefined}><b className="num">{num(d.status[s])}</b><span>{d.status[s] === 1 ? 'order' : 'orders'} {text}</span></Link></li>)}<li><Link to="/admin/stock?view=low" data-some={d.lowCount ? '' : undefined}><b className="num">{num(d.lowCount)}</b><span>running low</span></Link></li></ul>
      <section className="eyes" aria-label="Sales and orders" data-busy={dash.busy ? '' : undefined}>
        <div className="eyes-frame">{lens('Sales', num(k.revenue), 'EGP', k.revenue, b.revenue)}<i className="eyes-bridge" aria-hidden="true" />{lens('Orders', num(k.orders), '', k.orders, b.orders)}</div>
        <dl className="eyes-small">{small('Pairs sold', num(k.units), k.units, b.units)}{small('Average order', money(k.average), k.average, b.average)}{small('Cancelled', share(k.cancelled), k.cancelled, b.cancelled, { share: true, lessIsGood: true })}</dl>
        <p className="eyes-note">More or less {before}</p>
      </section>
      <Chart className="dash-card dash-wide" title={weekly ? 'Sales by week' : 'Sales by day'} extra={<ul className="dash-key"><li><i data-now="" />This period</li><li><i data-then="" />The period before</li></ul>} table={{ columns: [weekly ? 'Week' : 'Day', 'Sales', 'Orders', 'Period before'], rows: points.map(p => [p.full, money(p.value), num(p.orders), money(p.before)]) }}>
        <Plot label={`Sales from ${date(d.from)} to ${date(d.to)}`} points={points} height={300} draw={rings} tip={p => <><b>{money(p.value)}</b><span>{p.full}, {plural(p.orders, 'order')}</span>{p.then && <span>{money(p.before)} on {p.then.replace('Week', 'week')}</span>}</>} />
      </Chart>
      <Shelf />
      <Chart className="dash-card dash-wide" title="Best sellers" note="The bigger the name, the more it brought in." table={{ columns: ['Pair', 'Sold', 'Sales', 'In stock'], rows: d.products.map(p => [p.name, num(p.units), money(p.revenue), num(p.stock)]) }}>{d.products.length ? <Sight products={d.products} /> : <Empty>The first sale of this period puts a pair here.</Empty>}</Chart>
      <section className="dash-card"><header className="dash-head"><h2>Running low</h2><Link className="a-link" to="/admin/stock?view=low">All {num(d.lowCount)}</Link></header>
        {d.low.length ? <ul className="dash-low">{d.low.slice(0, 6).map(v => <li key={v.variantId}><Thumb src={v.image} size={58} /><span className="a-two-lines"><b>{v.name}</b><small>{v.colour}, {v.size.toLowerCase()}</small></span><b className="a-left" data-level={v.stock ? 'low' : 'out'}>{v.stock ? `${v.stock} left` : 'Sold out'}</b><Act className="a-btn a-btn-small" run={() => restock(v)} aria-label={`Add 10 to ${v.name}, size ${v.size}`}>+10</Act></li>)}</ul> : <Empty>Every pair has enough stock.</Empty>}</section>
      <section className="dash-card"><header className="dash-head"><h2>Latest orders</h2><Link className="a-link" to="/admin/orders">All orders</Link></header>
        <ul className="dash-latest">{d.recent.slice(0, 7).map(o => <li key={o.id}><Link to={'/admin/orders/' + o.id}><span className="a-two-lines"><b>{o.name}</b><small className="num">{o.number}, {ago(o.placedAt)}</small></span><Status value={o.status} /><b className="num">{money(o.total)}</b></Link></li>)}</ul></section>
      <Chart className="dash-card" title="When people order" table={{ columns: ['Hour', 'Orders'], rows: Array.from({ length: 24 }, (_, h) => [`${String(h).padStart(2, '0')}:00`, num(d.hours.reduce((n, day) => n + day[h], 0))]) }}><Heat hours={d.hours}>{busiest(d.hours)}</Heat></Chart>
      <Chart className="dash-card" title="How wide the faces are" table={{ columns: ['Size', 'Pairs'], rows: d.sizes.map(s => [s.size, num(s.units)]) }}><Bars rows={WIDTHS.map(([name, w]) => ({ key: name, name, value: sold(name), mark: <Wide w={w} /> }))} read={n => plural(n, 'pair')} />
        {strengths.length > 0 && <><h3>Strength of the readers</h3><Plot label="Readers sold by strength" points={strengths} height={170} whole lines={3} axis={num} draw={rings} left={30} tip={p => <><b>{plural(p.value, 'pair')}</b><span>of {p.label}</span></>} /></>}</Chart>
      <Chart className="dash-card" title="By kind" table={{ columns: ['Kind', 'Sales', 'Pairs'], rows: d.categories.map(c => [c.name, money(c.revenue), num(c.units)]) }}><Bars rows={d.categories.map(c => ({ key: c.slug, name: c.name, value: c.revenue }))} read={money} /></Chart>
      <Chart className="dash-card" title="Lenses and extras" table={{ columns: ['Extra', 'Times', 'Sales'], rows: d.extras.map(e => [e.name, num(e.units), money(e.revenue)]) }}>{d.extras.length ? <Bars rows={d.extras.slice(0, 6).map(e => ({ key: e.group + e.name, name: e.name, value: e.units }))} read={n => plural(n, 'time')} /> : <Empty>Nobody added an extra in this period.</Empty>}</Chart>
      <Chart className="dash-card dash-wide" title="Where it goes" table={{ columns: ['City', 'Sales', 'Orders'], rows: d.cities.map(c => [c.city, money(c.revenue), num(c.orders)]) }}><Bars rows={d.cities.slice(0, 8).map(c => ({ key: c.city, name: c.city, value: c.orders }))} read={n => plural(n, 'order')} /></Chart>
      {!can('products') && <p className="a-small">You can pack orders and count stock. Prices, products and codes are changed by a manager.</p>}
    </Page>
  );
}

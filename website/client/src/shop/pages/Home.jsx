import { Link, useTitle } from '../../core/router.jsx';
import { useLoad } from '../../core/store.jsx';
import { Trouble } from '../../common/bits.jsx';
import Card from '../parts/Card.jsx';
import Front from '../parts/Front.jsx';
import Rings from '../parts/Rings.jsx';
import Shapes from '../parts/Shapes.jsx';
import SmallPrint from '../parts/SmallPrint.jsx';
import TryTeaser from '../parts/TryTeaser.jsx';

export default function Home() {
  const { data, error, reload } = useLoad('/products'), items = data?.items, fresh = (items || []).filter(p => p.stock > 0).sort((a, b) => b.isNew - a.isNew || b.id - a.id).slice(0, 6);
  useTitle('Looksee: glasses for seeing, and for being seen', 'Glasses, sunglasses and readers. Try every pair on your own photo, add your prescription, delivered across Egypt.');
  return (
    <main id="main" className="home">
      <Front items={items} />
      {error && <div className="wrap"><Trouble error={error} retry={reload} /></div>}
      {items ? <Shapes items={items} /> : <div className="shapes" />}
      {fresh.length > 2 && <section className="fresh wrap" aria-labelledby="fresh-title"><div className="head-row"><h2 id="fresh-title">New on the nose</h2><Link className="link" to="/frames?sort=new">See all {items.length} pairs</Link></div><div className="cards">{fresh.map((p, i) => <Card key={p.id} product={p} index={i} />)}</div></section>}
      {items && <TryTeaser items={items} />}
      <SmallPrint />
      <Rings />
    </main>
  );
}

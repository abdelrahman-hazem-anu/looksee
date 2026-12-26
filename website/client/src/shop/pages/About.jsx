import { useTitle } from '../../core/router.jsx';

const CREDITS = [
  ['The head', '“Infinite, 3D Head Scan” by Lee Perry-Smith, based on a work at www.triplegangers.com, under the Creative Commons Attribution 3.0 licence. We made the file smaller and painted it: black on the front page, dark grey where it tries on a pair.'],
  ['The glasses', 'Drawn and modelled for this shop, in millimetres. The photos are computer renders of those models, and so is the pair you turn on its page.'],
  ['The letters', 'Anybody by The Anybody Project Authors (Etcetera Type Co) and Outfit by The Outfit Project Authors, both under the SIL Open Font License 1.1.'],
  ['The rings', 'The eye test uses the ring that the Swiss eye doctor Edmund Landolt published in 1888.'],
];
export default function About() {
  useTitle('About and credits, Looksee', 'What is real about this shop, and whose work is in it.');
  return (
    <main id="main" className="page about wrap">
      <h1>A shop for eyes, made for a class.</h1>
      <p className="lead">Looksee is a student project about databases. The bag, the accounts, the orders and the stock all work and are kept in a real database. The glasses do not exist, so nothing is sent and nothing is charged.</p>
      <dl className="credits">{CREDITS.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
    </main>
  );
}

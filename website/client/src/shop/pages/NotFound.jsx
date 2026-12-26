import { Link, useTitle } from '../../core/router.jsx';
import Loupe from '../parts/Loupe.jsx';

export default function NotFound({ what = 'There is no page at this address.' }) {
  useTitle('Not here, Looksee', 'This page is not here.');
  return (
    <main id="main" className="lost">
      <h1 className="sr">Not here</h1>
      <Loupe zoom={1.12} size="min(300px, 40vw)" from={[.5, .5]}><p className="lost-big" aria-hidden="true">404</p></Loupe>
      <div className="wrap lost-text"><p className="lead">{what} We looked twice, once with glasses.</p><Link className="btn btn-main" to="/frames">See the frames</Link></div>
    </main>
  );
}

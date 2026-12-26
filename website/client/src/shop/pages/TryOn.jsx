import { useEffect, useMemo, useRef, useState } from 'react';
import { Trouble } from '../../common/bits.jsx';
import { money } from '../../core/format.js';
import { hasGL, onFrame, useAwake, useCalm, useSeen } from '../../core/motion.js';
import { srcOf } from '../../core/pictures.js';
import { Link, useRoute, useTitle } from '../../core/router.jsx';
import { useLoad, useStore } from '../../core/store.jsx';
import { drawn, kindOf } from '../find.js';
import Camera from '../parts/Camera.jsx';
import Pins from '../parts/Pins.jsx';

// Your photo is kept in the memory of this tab, so you can look at a pair and come back. It is never stored or sent.
const kept = { photo: null, pins: null, tune: { pd: 63, yaw: 0, tip: 0, drop: 0 }, step: 'head' };
const TUNE = [['pd', 'Between your eyes', 52, 74, .5, v => v + ' mm'], ['drop', 'Up and down the nose', -.6, 1, .02, null], ['yaw', 'Your head turns', -.6, .6, .01, null], ['tip', 'Your head nods', -.4, .4, .01, null]];
async function toCanvas(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); img.close(); return c;
}

export default function TryOn() {
  const { query, go } = useRoute(), { say } = useStore(), { data, error, reload } = useLoad('/products'), items = useMemo(() => (data?.items || []).filter(p => p.model?.looks && p.colours.length), [data]);
  // Without a choice in the address it starts with a thick round pair with clear lenses.
  const p = items.find(x => x.slug === query.get('frame')) || items.find(x => x.slug === 'moon') || items[0], colour = p && (p.colours.find(c => c.name === query.get('colour')) || p.colours[0]), look = p && (p.model.looks[colour.name] || Object.values(p.model.looks)[0]);
  const canvas = useRef(null), scene = useRef(null), glass = useRef(null), file = useRef(null), last = useRef(null), able = useMemo(hasGL, []), [box, seen] = useSeen(), awake = useAwake(), still = useCalm();
  const [step, setStep] = useState(kept.step === 'camera' ? 'head' : kept.step), [photo, setPhoto] = useState(kept.photo), [pins, setPins] = useState(kept.pins), [tune, setTune] = useState(kept.tune), [size, setSize] = useState([0, 0]), [live, setLive] = useState(false), [busy, setBusy] = useState(false);
  useTitle('Try them on, Looksee', 'See every pair on your own photo. The picture stays on your device.');
  useEffect(() => { Object.assign(kept, { photo, pins, tune, step }); }, [photo, pins, tune, step]);
  const own = step === 'photo' || step === 'pins';

  // The mirror takes the shape of the photo.
  useEffect(() => { const el = glass.current, f = () => { const w = el.clientWidth, most = Math.max(380, innerHeight * (innerWidth < 900 ? .62 : .72)), ratio = own && photo ? photo.canvas.height / photo.canvas.width : innerWidth < 900 ? (able ? .98 : .667) : .86, h = Math.min(most, w * ratio); setSize(own && photo ? [Math.round(Math.min(w, h / ratio)), Math.round(h)] : [w, Math.round(h)]); }; f(); const o = new ResizeObserver(f); o.observe(el); addEventListener('resize', f); return () => { o.disconnect(); removeEventListener('resize', f); }; }, [own, photo]);
  useEffect(() => {
    if (!p || !able) return; let gone = false, s; const el = canvas.current, lost = e => { e.preventDefault(); setLive(false); };
    import('../fx/mirror.js').then(async ({ Mirror }) => { if (gone) return; s = scene.current = new Mirror(el, still); el.addEventListener('webglcontextlost', lost); if (await s.open(p.model, look, p.name) && !gone) setLive(true); }).catch(() => {});
    return () => { gone = true; el.removeEventListener('webglcontextlost', lost); s?.dispose(); scene.current = null; setLive(false); };
  }, [!!p, still]); // eslint-disable-line
  const pose = () => { const k = size[0] / photo.canvas.width; return { a: pins[0].map(v => v * k), b: pins[1].map(v => v * k), ...tune }; };
  // Photo or head, and the size of the picture.
  useEffect(() => { const s = scene.current; if (!s || !live || !size[0]) return; let gone = false; if (own && photo) { s.stand(pose()); s.photo(photo.canvas); s.put(p.model, look, p.name); } else if (s.mode === 'photo') { s.photo(null); s.put(p.model, look, p.name); } Promise.resolve(s.resize(size[0], size[1], devicePixelRatio)).then(() => { if (!gone) s.frame(.016); }); return () => { gone = true; }; }, [live, own, photo, size[0], size[1]]); // eslint-disable-line
  useEffect(() => { const s = scene.current; if (!s || !live || !size[0]) return; const name = s.name !== p.name; if (own && photo) s.stand(pose()); s.put(p.model, look, p.name); if (!own && name) s.resize(size[0], size[1], devicePixelRatio); s.frame(.016); }, [p?.id, look]); // eslint-disable-line
  useEffect(() => { const s = scene.current; if (!s || !live || !own || !photo || !size[0]) return; const before = s.pose?.pd; s.stand(pose()); if (before !== tune.pd) s.put(p.model, look, p.name); s.frame(.016); }, [pins, tune, live, own, size[0]]); // eslint-disable-line
  useEffect(() => live && seen && awake && !own ? onFrame((t, dt) => { const s = scene.current; if (!s) return; s.frame(dt); if (s.pace(dt)) s.resize(size[0], size[1], devicePixelRatio); }) : undefined, [live, seen, awake, own, size]);

  const use = c => { if (photo?.url) URL.revokeObjectURL(photo.url); c.toBlob(b => { setPhoto({ canvas: c, url: URL.createObjectURL(b), placed: [] }); setPins([[c.width * .39, c.height * .42], [c.width * .61, c.height * .42]]); setTune(t => ({ ...t, yaw: 0, tip: 0, drop: 0 })); setStep('pins'); }, 'image/jpeg', .9); };
  const choose = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { use(await toCanvas(f)); } catch { say('This file could not be read as a picture. Try a JPG or PNG.', { bad: true }); } };
  const forget = () => { if (photo?.url) URL.revokeObjectURL(photo.url); setPhoto(null); setPins(null); setStep('head'); };
  const save = async () => { const s = scene.current; if (!s) return; setBusy(true); try { const [w, h] = own ? [photo.canvas.width, photo.canvas.height] : [size[0] * 2, size[1] * 2], blob = await s.picture(w, h), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `looksee-${p.slug}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('The picture is in your downloads.'); } catch { say('The picture could not be saved.', { bad: true }); } setBusy(false); };
  const wear = (slug, name) => go(`/try-on?frame=${slug}${name ? '&colour=' + encodeURIComponent(name) : ''}`, { replace: true, keep: true });
  const down = e => { if (own || !live) return; e.currentTarget.setPointerCapture(e.pointerId); last.current = [e.clientX, e.clientY]; }, move = e => { if (!last.current) return; scene.current.drag(e.clientX - last.current[0], e.pointerType === 'mouse' ? e.clientY - last.current[1] : 0); last.current = [e.clientX, e.clientY]; }, up = () => { last.current = null; };
  const key = e => { const v = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] }[e.key]; if (v && !own && scene.current) { e.preventDefault(); scene.current.drag(...v); } };

  return (
    <main id="main" className="page try" data-step={step}>
      <h1>Try them on</h1>
      {error && <Trouble error={error} retry={reload} />}
      <div className="try-top" ref={box}>
        <div className="mirror" ref={glass} style={able ? undefined : { minHeight: 0 }}>
          <div className="mirror-in" data-own={own ? '' : undefined} style={size[0] ? { width: size[0], height: size[1] } : undefined}>
            {step === 'camera' ? <Camera onTake={use} onClose={() => setStep(photo ? 'photo' : 'head')} /> : <>
              {!live && p && (own && photo ? <img src={photo.url} alt="Your photo" /> : drawn(p.image) && <img src={srcOf(`/pairs/${p.slug}-worn.webp`)} alt={`A dark grey head wearing ${p.name}`} />)}
              {step === 'pins' && photo && size[0] > 0 && <><img src={photo.url} alt="Your photo" className="mirror-photo" /><Pins photo={photo} size={size} pins={pins} onChange={setPins} /></>}</>}
            <canvas ref={canvas} hidden={step === 'camera' || step === 'pins' || !live} tabIndex={live && !own ? 0 : -1} role="img" aria-label={p ? (own ? `Your photo with ${p.name} on` : `A dark grey head wearing ${p.name}. Turn it with the arrow keys.`) : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} />
          </div>
        </div>
        <div className="try-side dark">
          {step === 'pins' ? <div className="try-step"><h2>Put a ring on each pupil</h2><p>Drag them, or use the arrow keys. That tells us how big your face is in the picture, so the pair gets its real size.</p><div className="row"><button type="button" className="btn btn-main" onClick={() => { setStep('photo'); glass.current.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }}>That is right</button><button type="button" className="btn-plain" onClick={forget}>Throw the photo away</button></div></div> : <>
            <div className="try-step"><h2>Whose face?</h2>
              <div className="pills"><button type="button" className="pill" aria-pressed={!own && step !== 'camera'} onClick={() => setStep('head')}>Our head</button>{photo && <button type="button" className="pill" aria-pressed={own} onClick={() => setStep('photo')}>Your photo</button>}<button type="button" className="pill" aria-pressed="false" disabled={!able} onClick={() => file.current.click()}>{photo ? 'Another photo' : 'Choose a photo'}</button><button type="button" className="pill" aria-pressed={step === 'camera'} disabled={!able} onClick={() => setStep('camera')}>Use the camera</button></div>
              <input ref={file} type="file" accept="image/*" className="sr" tabIndex="-1" aria-label="Choose a photo" onChange={choose} />
              <p className="quiet">{able ? 'Your picture stays in this browser tab. We never receive it, and it is gone when you close the tab.' : 'This browser cannot draw in 3D. Our head can still show you every pair, in its first colour.'}</p></div>
            {own && photo && <div className="try-step tune">{TUNE.map(([id, name, min, max, by, text]) => <label key={id}><span>{name}{text && <b className="num">{text(tune[id])}</b>}</span><input type="range" min={min} max={max} step={by} value={tune[id]} onChange={e => setTune({ ...tune, [id]: Number(e.target.value) })} /></label>)}<div className="row"><button type="button" className="btn-plain" onClick={() => setStep('pins')}>Move the rings</button><button type="button" className="btn-plain" onClick={forget}>Throw the photo away</button></div></div>}
          </>}
          {p && step !== 'pins' && <div className="try-pair"><div className="try-name"><h2>{p.name}</h2><span className="num">{money(p.price)}</span><span className="quiet">{kindOf(p)}</span></div>
            {p.colours.length > 1 && <div className="pills" role="group" aria-label="Colour">{p.colours.map(c => <button key={c.name} type="button" className="pill" aria-pressed={c === colour} onClick={() => wear(p.slug, c.name)}><i style={{ background: c.hex }} />{c.name}</button>)}</div>}
            <div className="row"><Link className="btn btn-main" to={`/frames/${p.slug}?colour=${encodeURIComponent(colour.name)}`}>Go to {p.name}</Link>{live && step !== 'camera' && <button type="button" className="btn" disabled={busy} onClick={save}>Save the picture</button>}</div></div>}
        </div>
      </div>
      <div className="try-strip" role="group" aria-label="All pairs">{items.map(x => <button key={x.id} type="button" aria-pressed={x === p} onClick={e => { wear(x.slug); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); }}><img src={x.image} alt="" width="210" height="140" loading="lazy" /><span>{x.name}</span></button>)}</div>
    </main>
  );
}

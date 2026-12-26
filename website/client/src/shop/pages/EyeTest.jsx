import { useEffect, useRef, useState } from 'react';
import { clamp, useCalm } from '../../core/motion.js';
import { Link, useTitle } from '../../core/router.jsx';
import { Ring } from '../parts/Rings.jsx';

// The ring is drawn as opticians draw it: five openings wide. For a value of 1.0 the opening is one arc minute, seen from where you sit.
const LEVELS = [.1, .16, .25, .32, .4, .5, .63, .8, 1, 1.25], CARD = [85.6, 53.98], KEYS = { ArrowRight: 0, ArrowDown: 90, ArrowLeft: 180, ArrowUp: 270 }, NAMES = { 0: 'right', 90: 'bottom', 180: 'left', 270: 'top' };
const FAR = [[40, 'Phone in your hand', '40 cm'], [60, 'At arm’s length', '60 cm'], [100, 'One big step back', '1 m'], [200, 'Two big steps back', '2 m']];
const opening = (value, cm) => cm * 10 * Math.tan(Math.PI / 10800 / value);                                             // in millimetres
const finest = (cm, mm) => { let n = -1; LEVELS.forEach((v, i) => { if (opening(v, cm) * mm * devicePixelRatio >= 1.5) n = i; }); return n; };   // the last level this screen can draw cleanly
const CHART = ['L', 'OO', 'KSE', 'EYOU', 'NEXTT', 'IMEAND', 'BRINGAF', 'RIENDWHO', 'SAYSTHEYS', 'EEFURTHER'];
const SCREEN = 'looksee.screen', guess = () => { try { const v = Number(localStorage.getItem(SCREEN)); if (v >= 2.8 && v <= 8) return v; } catch { /* a private window */ } return innerWidth < 600 ? +(innerWidth / 65).toFixed(2) : 4.4; };
const say = v => v >= 1 ? 'That is what most young eyes manage, or better.' : v >= .63 ? 'Good for most things. Signs far away may look a little soft.' : v >= .32 ? 'You would probably enjoy a pair for this distance.' : v > 0 ? 'Let an optician have a look at this eye.' : 'Even the largest ring was hard to see. Let an eye doctor have a look soon.';
const pick = not => { const all = [0, 90, 180, 270].filter(t => t !== not); return all[Math.floor(Math.random() * all.length)]; };

export default function EyeTest() {
  const still = useCalm(), [mm, setMm] = useState(guess), [cm, setCm] = useState(() => { const near = innerWidth < 600 ? [40, 60] : [60, 100]; return near.find(d => finest(d, mm) >= 7) || near[1]; }), [step, setStep] = useState('set'), [eye, setEye] = useState('right'), [run, setRun] = useState(null), [gone, setGone] = useState(false), [seen, setSeen] = useState({}), [phone, setPhone] = useState(() => innerWidth < 600);
  const from = useRef(null), wait = useRef(0), field = useRef(null), head = useRef(null), top = finest(cm, mm), value = run && LEVELS[run.level], now = seen[eye];
  useTitle('Eye test, Looksee', 'Ten sizes of the same ring, drawn to scale on your screen. It takes a minute per eye.');
  useEffect(() => { const f = () => setPhone(innerWidth < 600); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { try { localStorage.setItem(SCREEN, String(mm)); } catch { /* a private window */ } }, [mm]);
  const start = which => { setEye(which); setRun({ level: 0, turn: pick(), right: 0, wrong: 0, n: 1 }); setGone(false); setStep('test'); };
  // Three rings per size. Two right ones take you on, two wrong ones end it.
  const answer = way => {
    if (gone || !run) return; setGone(true);
    const right = run.right + (way === run.turn), wrong = run.wrong + (way !== run.turn), done = (got, all) => { setSeen(s => ({ ...s, [eye]: { value: got, all, cm } })); setStep('done'); };
    wait.current = setTimeout(() => {
      setGone(false); if (wrong > 1) return done(run.level ? LEVELS[run.level - 1] : 0, false);
      if (right > 1) { if (run.level >= top) return done(LEVELS[run.level], top < LEVELS.length - 1); return setRun({ level: run.level + 1, turn: pick(run.turn), right: 0, wrong: 0, n: run.n + 1 }); }
      setRun({ ...run, turn: pick(run.turn), right, wrong, n: run.n + 1 });
    }, still ? 60 : 210);
  };
  useEffect(() => () => clearTimeout(wait.current), [step]);
  const last = useRef(answer); last.current = answer;
  useEffect(() => { if (step !== 'test') return; const f = e => { if (e.key in KEYS) { e.preventDefault(); if (!e.repeat) last.current(KEYS[e.key]); } else if (e.key === 'Escape') setStep('set'); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [step]);
  useEffect(() => { if (step !== 'set' || run) { head.current?.focus({ preventScroll: true }); field.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } }, [step, eye]); // eslint-disable-line
  const swipe = e => { const a = from.current; from.current = null; if (!a || step !== 'test') return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (Math.hypot(x, y) < 34) return; last.current(Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 180) : (y > 0 ? 90 : 270)); };
  const card = phone ? [CARD[1], CARD[0]] : CARD, size = run ? 5 * opening(value, cm) * mm : 0, other = eye === 'right' ? 'left' : 'right', best = LEVELS.indexOf(now?.value);

  return (
    <main id="main" className="page test" data-step={step}>
      <div className="test-side">
        <h1>Eye test</h1>
        {step === 'set' && <>
          <p className="lead">Ten sizes of the same ring. You say on which side it is open.</p>
          <div className="test-set"><h2>First, the size of your screen</h2><p>Hold a bank card flat against it, and pull the slider until the black shape is just as big.</p>
            <label className="test-size"><span className="sr">Size of the card on the screen</span><input type="range" min="3" max="7.5" step=".02" value={mm} onChange={e => setMm(Number(e.target.value))} aria-valuetext={`${mm.toFixed(1)} dots per millimetre`} /></label></div>
          <fieldset className="test-set"><legend><h2>Then, how far away you sit</h2></legend>
            <div className="test-far">{FAR.filter(([d]) => phone ? d < 200 : d > 40).map(([d, name, short]) => { const n = finest(d, mm); return <label key={d}><input type="radio" name="far" checked={cm === d} onChange={() => setCm(d)} /><span><b>{short}</b>{name}</span><span className="quiet num">{n === LEVELS.length - 1 ? 'all ten sizes' : `up to ${LEVELS[Math.max(0, n)]}`}</span></label>; })}</div></fieldset>
          <button type="button" className="btn btn-main" onClick={() => start('right')}>Start with your right eye</button>
          <p className="quiet">{cm > 60 ? 'Ask a friend to press the keys for you. ' : ''}Keep your glasses on if you wear them for this distance.</p></>}
        {step === 'test' && <div className="test-now" aria-live="polite"><h2 ref={head} tabIndex="-1">{eye === 'right' ? 'Right eye. Cover the left one.' : 'Left eye. Cover the right one.'}</h2><p className="lead">On which side is the ring open? {phone ? 'Swipe that way, or press the arrow.' : 'Press the arrow key for that side.'}</p><div className="row"><button type="button" className="btn" onClick={() => answer(null)}>I cannot tell</button><button type="button" className="btn-plain" onClick={() => setStep('set')}>Stop</button></div></div>}
        {step === 'done' && now && <div className="test-now"><h2 ref={head} tabIndex="-1">Your {eye} eye reads <span className="num">{now.value || 'below 0.1'}</span></h2><p className="lead">{now.all ? `That is the smallest ring this screen can draw for ${FAR.find(f => f[0] === now.cm)[2]}, and you saw it. Sit further back to find out more.` : say(now.value)}</p>
          {seen[other] && <p>Your {other} eye read <b className="num">{seen[other].value || 'below 0.1'}</b>.</p>}
          <div className="row"><button type="button" className={'btn' + (seen[other] ? '' : ' btn-main')} onClick={() => start(seen[other] ? eye : other)}>{seen[other] ? 'Test this eye again' : `Now the ${other} eye`}</button>{seen[other] && <Link className="btn btn-main" to="/frames">Find a pair</Link>}<button type="button" className="btn-plain" onClick={() => setStep('set')}>Change the distance</button></div>
          <p className="quiet">A game with real sizes, not a medical test. If your sight has changed lately, see an eye doctor. Soft up close, but sharp across the street? Then you want <Link className="link" to="/frames?category=readers">readers</Link>.</p></div>}
      </div>
      <div ref={field} className="test-field" onPointerDown={e => { if (step === 'test' && !e.target.closest('button')) { from.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); } }} onPointerUp={swipe} onPointerCancel={() => { from.current = null; }}>
        {step === 'set' && <div className="test-card" aria-hidden="true" style={{ width: card[0] * mm, height: card[1] * mm, borderRadius: 3.2 * mm }}><Ring size={7 * mm} turn={315} ground="var(--ink)" /><span>Your card goes here</span></div>}
        {step === 'test' && run && <><div key={run.n} className="test-ring" data-gone={gone ? '' : undefined} role="img" aria-label="A ring with one opening"><Ring size={size} turn={run.turn} ground="var(--foam)" /></div>
          {[270, 0, 90, 180].map(t => <button key={t} type="button" className="test-way" data-way={NAMES[t]} aria-label={`Open at the ${NAMES[t]}`} onClick={() => answer(t)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-3.5 -7L4 0L-3.5 7" transform={`rotate(${t})`} /></svg></button>)}</>}
        {step === 'done' && now && <div className="test-chart" aria-hidden="true">{CHART.map((w, i) => <span key={w} style={{ '--n': i, '--soft': `${clamp((i - best) * .11, 0, .5)}em` }}>{w}</span>)}</div>}
      </div>
      <ol className="test-levels num" aria-label="The ten sizes">{LEVELS.map((v, i) => { const at = step === 'test' ? run.level : step === 'done' ? best : -1; return <li key={v} aria-current={step === 'test' && i === at ? 'step' : undefined} data-sharp={i <= at || step === 'set' ? '' : undefined} data-no={i > top ? '' : undefined} style={{ '--n': i }}>{v}</li>; })}</ol>
    </main>
  );
}

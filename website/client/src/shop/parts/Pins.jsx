// Two rings that you put on your own pupils. A small lens above the finger shows what is under it.
import { useRef, useState } from 'react';
import { clamp } from '../../core/motion.js';
import { pupil } from '../fx/pupil.js';

export default function Pins({ photo, size, pins, onChange }) {
  const box = useRef(null), [held, setHeld] = useState(-1), k = size[0] / photo.canvas.width, Z = 3, LENS = 132;
  const at = i => [pins[i][0] * k, pins[i][1] * k], put = (i, x, y) => { const next = [...pins]; next[i] = [clamp(x / k, 4, photo.canvas.width - 4), clamp(y / k, 4, photo.canvas.height - 4)]; onChange(next); };
  const move = i => e => { if (held !== i) return; const r = box.current.getBoundingClientRect(); put(i, e.clientX - r.left, e.clientY - r.top); };
  // The first time you let go of a ring it jumps to the pupil below it. After that it stays exactly where you leave it.
  const drop = i => () => { if (held !== i) return; setHeld(-1); if (photo.placed[i]) return; photo.placed[i] = true; const next = [...pins]; next[i] = pupil(photo.canvas, pins[i], Math.hypot(pins[0][0] - pins[1][0], pins[0][1] - pins[1][1])); onChange(next); };
  const key = i => e => { const s = e.shiftKey ? 8 : 2, v = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (!v) return; e.preventDefault(); photo.placed[i] = true; const [x, y] = at(i); put(i, x + v[0], y + v[1]); };
  return (
    <div ref={box} className="pins">
      {pins.map((_, i) => { const [x, y] = at(i); return (
        <button key={i} type="button" className="pin" data-held={held === i ? '' : undefined} style={{ transform: `translate(${x}px, ${y}px)` }} aria-label={`Ring for the eye on the ${i ? 'right' : 'left'} side of the picture. Move it with the arrow keys.`} onPointerDown={e => { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); setHeld(i); }} onPointerMove={move(i)} onPointerUp={drop(i)} onPointerCancel={drop(i)} onKeyDown={key(i)}><i /></button>); })}
      {held >= 0 && (() => { const [x, y] = at(held), above = y > LENS + 50; return <div className="pin-lens" aria-hidden="true" style={{ width: LENS, height: LENS, transform: `translate(${clamp(x - LENS / 2, 0, size[0] - LENS)}px, ${above ? y - LENS - 42 : y + 42}px)`, backgroundImage: `url(${photo.url})`, backgroundSize: `${size[0] * Z}px ${size[1] * Z}px`, backgroundPosition: `${LENS / 2 - x * Z}px ${LENS / 2 - y * Z}px` }} />; })()}
    </div>
  );
}

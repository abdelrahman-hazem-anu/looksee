import { useEffect, useRef, useState } from 'react';

const WHY = { NotAllowedError: 'The browser is not allowed to use the camera. Allow it in the address bar, or choose a photo.', NotFoundError: 'No camera was found on this device. Choose a photo instead.', NotReadableError: 'Another program is using the camera. Close it and try again.' };
/** A mirror with one button. The camera goes off as soon as the picture is taken, or when you leave. */
export default function Camera({ onTake, onClose }) {
  const video = useRef(null), [ready, setReady] = useState(false), [problem, setProblem] = useState('');
  useEffect(() => {
    let stream, gone = false; if (!navigator.mediaDevices?.getUserMedia) { setProblem('This browser cannot use the camera here. Choose a photo instead.'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }).then(s => { if (gone) { s.getTracks().forEach(t => t.stop()); return; } stream = s; video.current.srcObject = s; }).catch(e => { if (!gone) setProblem(WHY[e.name] || 'The camera did not start. Choose a photo instead.'); });
    return () => { gone = true; stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  // The picture is kept the way a mirror shows it, because that is how you know your own face.
  const take = () => { const v = video.current, c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0); onTake(c); };
  return (
    <div className="camera">
      {problem ? <p className="camera-no" role="alert">{problem}</p> : <video ref={video} autoPlay muted playsInline onLoadedMetadata={() => setReady(true)} aria-label="Your camera" />}
      <div className="camera-row">{!problem && <button type="button" className="btn btn-main" disabled={!ready} onClick={take}>Take the picture</button>}<button type="button" className="btn camera-close" onClick={onClose}>Close the camera</button></div>
    </div>
  );
}

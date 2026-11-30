'use client';

import { useEffect, useState } from 'react';

export function Curtain() {
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const mq = matchMedia('(min-width: 760px) and (prefers-reduced-motion: no-preference)');
    const connection = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}}).connection;
    if (!mq.matches || connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '') || location.hash) return;
    try { if (sessionStorage.getItem('sarathi:traveller')) return; } catch { /* optional storage */ }
    setPlay(true);
    const stop = () => setPlay(false);
    const timeout = setTimeout(stop, 3300);
    window.addEventListener('scroll', stop, {once:true});
    mq.addEventListener('change', stop);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('scroll', stop);
      mq.removeEventListener('change', stop);
    };
  }, []);
  if (!play) return null;
  return <video className="traveller" aria-hidden="true" muted playsInline autoPlay disablePictureInPicture
    onPlaying={() => {try {sessionStorage.setItem('sarathi:traveller', '1');} catch { /* optional storage */ }}}
    onEnded={() => setPlay(false)} onError={() => setPlay(false)}>
    <source src="/cinema/v1/opening.webm" type="video/webm" />
    <source src="/cinema/v1/opening.mp4" type="video/mp4" />
  </video>;
}

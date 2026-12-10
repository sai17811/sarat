'use client';

import { useEffect } from 'react';
import { measureReels, scrollState, updateScroll } from '@/lib/scroll';

/** Native scrolling stays in charge. Only measure again when layout changes. */
export function ScrollManager() {
  useEffect(() => {
    let frame = 0;
    let dirty = true;
    const draw = () => {
      frame = 0;
      if(dirty){ measureReels(); dirty=false; }
      updateScroll(window.scrollY);
      const phase=scrollState.opening?'opening':'chapters';
      if(document.body.dataset.hallPhase!==phase)document.body.dataset.hallPhase=phase;
      window.dispatchEvent(new Event('sarathi:scroll-frame'));
    };
    const queue = () => { if(!frame)frame=requestAnimationFrame(draw); };
    const measure = () => { dirty=true; queue(); };
    const resize = new ResizeObserver(measure);
    document.querySelectorAll('[data-reel]').forEach(el => resize.observe(el));
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', measure, {passive:true});
    draw();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      delete document.body.dataset.hallPhase;
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', measure);
    };
  }, []);
  return null;
}

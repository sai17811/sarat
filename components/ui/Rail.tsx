'use client';

import { useEffect, useRef } from 'react';
import { scrollState } from '@/lib/scroll';

const titles = ['Opening', 'Now showing', 'Experience', 'Recliners', 'Our story', 'Events', 'Visit'];
const pad = (n: number) => String(n).padStart(2, '0');

export function Rail() {
  const buttons = useRef<(HTMLAnchorElement | null)[]>([]);
  const meter = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let active = -1;
    const update = () => {
      const idx = Math.min(titles.length - 1,scrollState.chapter);
      meter.current?.style.setProperty('--film-progress',String(scrollState.progress));
      if(idx===active)return;
      active=idx;
      buttons.current.forEach((a,i)=>{ if(i===idx)a?.setAttribute('aria-current','location'); else a?.removeAttribute('aria-current'); });
      if(label.current)label.current.textContent=pad(idx+1)+' / 07 · '+titles[idx];
    };
    update();
    window.addEventListener('sarathi:scroll-frame',update);
    return ()=>window.removeEventListener('sarathi:scroll-frame',update);
  }, []);
  return (
    <>
      <nav className="rail" aria-label="Cinema chapters">
        {titles.map((title,i)=>(
          <a key={title} href={'#r'+(i+1)} ref={el=>{buttons.current[i]=el;}} aria-label={title} title={title}>R{i+1}</a>
        ))}
      </nav>
      <div className="film-scroll-meter" ref={meter} aria-hidden="true"><span ref={label}>01 / 07 · Opening</span></div>
    </>
  );
}

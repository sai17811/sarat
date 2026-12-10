'use client';
import { useEffect, useRef, useState } from 'react';
import type { bootHall } from './sarathiHall';
import { scrollState } from '@/lib/scroll';

export function CinemaOpening() {
  const mount=useRef<HTMLDivElement>(null);
  const api=useRef<ReturnType<typeof bootHall>|null>(null);
  const [load,setLoad]=useState(false);
  const [status,setStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle');

  useEffect(()=>{
    const target=mount.current;if(!target)return;
    const signal=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    if(signal?.saveData||['slow-2g','2g'].includes(signal?.effectiveType??''))return;
    let queued=0;let started=false;
    const begin=()=>{
      if(started)return;
      started=true;setLoad(true);o.disconnect();window.removeEventListener('scroll',schedule);
    };
    const scan=()=>{
      queued=0;
      const r=target.getBoundingClientRect();
      if(r.top<innerHeight*.84&&r.bottom>innerHeight*.16)begin();
    };
    const schedule=()=>{if(!queued)queued=requestAnimationFrame(scan);};
    const o=new IntersectionObserver(([e])=>{if(e.isIntersecting)begin();},{threshold:.15});
    o.observe(target);
    window.addEventListener('scroll',schedule,{passive:true});
    schedule();
    return ()=>{o.disconnect();cancelAnimationFrame(queued);window.removeEventListener('scroll',schedule);};
  },[]);

  useEffect(()=>{
    if(!load)return;
    let active=true;setStatus('loading');
    const fail=()=>{
      if(!active)return;
      active=false;
      clearTimeout(deadline);
      api.current?.dispose();api.current=null;
      setStatus('error');
    };
    const deadline=window.setTimeout(fail,12000);
    void import('./sarathiHall').then(({bootHall})=>{
      if(!active||!mount.current)return;
      api.current=bootHall(mount.current,{
        ready:({triangles,draws})=>{
          if(!active||!mount.current)return;
          clearTimeout(deadline);
          mount.current.dataset.triangles=String(triangles);mount.current.dataset.draws=String(draws);
          setStatus('ready');
        },
        error:()=>{queueMicrotask(fail);},
        status:()=>{},
        time:()=>{},
        select:()=>{},
      });
    }).catch(fail);
    return ()=>{active=false;clearTimeout(deadline);api.current?.dispose();api.current=null;};
  },[load]);

  useEffect(()=>{
    if(status!=='ready')return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastPhase:boolean|undefined;
    const draw=()=>{
      const opening=scrollState.opening;
      if(opening!==lastPhase){
        api.current?.setOpeningActive(opening);lastPhase=opening;
      }
      if(!motion.matches)api.current?.journey(scrollState.progress);
    };
    draw();
    window.addEventListener('sarathi:scroll-frame',draw);
    motion.addEventListener('change',draw);
    return ()=>{
      window.removeEventListener('sarathi:scroll-frame',draw);
      motion.removeEventListener('change',draw);
    };
  },[status]);

  return (
    <div className="cinema-booking-stage fullscreen-stage">
      <div className="hall-scroll-track">
        <figure className="opening-frame interactive-frame" aria-label="Interactive Sarathi Cinemas auditorium">
          <div className="opening-image interactive-room" data-mode={status} ref={mount} />
        </figure>
      </div>
    </div>
  );
}

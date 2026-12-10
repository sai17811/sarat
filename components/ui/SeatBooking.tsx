'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { bootHall } from './sarathiHall';
import seats from '@/lib/sarathi-real-seats.json';
import { SHOW_SLOTS } from '@/lib/booking';

const rows=[...new Set(seats.map(s=>s.row))];
const getSeat=(id:string)=>seats.find(s=>s.id===id);
const price=(id:string)=>getSeat(id)?.tier==='Recliner'?350:200;
const max=6;
const money=(n:number)=>'₹'+n.toLocaleString('en-IN');

export function SeatBooking(){
  const params=useSearchParams();
  const recliners=params.get('section')==='recliners';
  const slotParam=params.get('slot'), slot=slotParam&&/^\d$/.test(slotParam)?SHOW_SLOTS[Number(slotParam)]:slotParam==='0'?SHOW_SLOTS[0]:undefined;
  const screenParam=params.get('screen')??'1';
  const screen=/^[1-6]$/.test(screenParam)?screenParam:'1';
  const dateParam=params.get('date')??'';
  const dateValue=/^\d{4}-\d{2}-\d{2}$/.test(dateParam)?new Date(dateParam+'T12:00:00'):null;
  const day=dateValue&&Number.isFinite(dateValue.valueOf())?dateValue.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}):'';
  const [picked,setPicked]=useState<string[]>([]);
  const [focused,setFocused]=useState<string|null>(null);
  const [bank,setBank]=useState<'left'|'right'>('left');
  const [status,setStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle');
  const [requested,setRequested]=useState(false);
  const [confirmed,setConfirmed]=useState(false);
  const [notice,setNotice]=useState('');
  const host=useRef<HTMLDivElement>(null);
  const api=useRef<ReturnType<typeof bootHall>|null>(null);
  const confirmation=useRef<HTMLHeadingElement>(null);

  function choose(id:string){
    const s=getSeat(id);
    if(!s||s.status==='taken'||confirmed)return;
    const already=picked.includes(id);
    if(!already&&picked.length>=max){setNotice('Choose up to 6 seats.');return;}
    setNotice('');
    const next=already?picked.filter(x=>x!==id):[...picked,id];
    setPicked(next);setFocused(null);
    const signal=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    if(!signal?.saveData&&!['slow-2g','2g'].includes(signal?.effectiveType??'')&&status!=='error')setRequested(true);
  }

  useEffect(()=>{
    const signal=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    if(!signal?.saveData&&!['slow-2g','2g'].includes(signal?.effectiveType??''))setRequested(true);
  },[]);
  useEffect(()=>{
    if(!requested)return;
    let active=true;
    setStatus('loading');
    const fail=()=>{
      if(!active)return;
      active=false;clearTimeout(deadline);
      api.current?.dispose();api.current=null;
      setStatus('error');setRequested(false);
    };
    const deadline=window.setTimeout(fail,12000);
    void import('./sarathiHall').then(({bootHall})=>{
      if(!active||!host.current)return;
      api.current=bootHall(host.current,{
        ready:()=>{if(active){clearTimeout(deadline);setStatus('ready');}},
        error:()=>queueMicrotask(fail),select:()=>{},time:()=>{},status:()=>{},
      },'booking');
    }).catch(fail);
    return ()=>{active=false;clearTimeout(deadline);api.current?.dispose();api.current=null;};
  },[requested]);
  useEffect(()=>{
    if(status!=='ready')return;
    if(focused)api.current?.seat(focused);
    else api.current?.bookingOverview();
  },[status,focused]);
  useEffect(()=>{if(status==='ready')api.current?.markBookingSeats(picked,focused);},[picked,focused,status]);
  useEffect(()=>{if(confirmed)confirmation.current?.focus();},[confirmed]);
  const total=picked.reduce((sum,id)=>sum+price(id),0);

  return (
    <main className="seat-booking immersive-booking">
      <header className="booking-mast">
        <Link href="/" className="booking-home"><span lang="te">సారథి</span><span>Sarathi <small>Cinemas</small></span></Link>
        <Link href="/#r2" className="booking-return">← Back to showtimes</Link>
      </header>
      <div className="booking-heading">
        <p className="mono booking-eyebrow">Sarathi Cinemas · Rajahmundry</p>
        <h1>Choose your seats<span>.</span></h1>
        <div className="booking-meta">
          <strong>Aakasamlo Oka Tara</strong><span>{[day,slot,'Screen '+screen.padStart(2,'0')].filter(Boolean).join(' · ')}</span>
          <span className="booking-demo mono">Booking demo</span>
        </div>
      </div>
      <div className="booking-layout">
        <section className="booking-console booking-map-panel" id="seat-map-panel" aria-label="Seat selection">
          {confirmed ? <div className="booking-result">
            <span className="mono">Demo complete · No payment</span>
            <h2 tabIndex={-1} ref={confirmation}>Seats {picked.join(', ')}</h2>
            <p>No real tickets were booked.</p>
            <button className="booking-action" type="button" onClick={()=>{setConfirmed(false);setPicked([]);setFocused(null);}}>Choose again</button>
          </div> : <>
            <div className="booking-map-scroll">
            <header className="booking-map-head">
              <div><p className="booking-eyebrow mono">01 · Select</p><h2>Seat map</h2></div>
              {recliners&&<button type="button" className="booking-action" onClick={()=>{document.getElementById('recliner-row')?.scrollIntoView({block:'center'});}}>Go to recliners ↓</button>}
            </header>
            <div className="booking-legend mono"><span>Available</span><span>Booked</span><span>Selected</span></div>
            <div className="booking-screen-label mono">Screen</div>
            <div className="booking-bank" role="group" aria-label="Seat map section">
              <button type="button" aria-pressed={bank==='left'} onClick={()=>setBank('left')}>Left · 01–07</button>
              <button type="button" aria-pressed={bank==='right'} onClick={()=>setBank('right')}>Right · 08–14</button>
            </div>
            <div className="actual-seat-map" data-bank={bank} role="group" aria-label="Auditorium seat map">
              {rows.map(row=><div key={row} id={row==='H'?'recliner-row':undefined} className="real-seat-row" data-tier={seats.find(s=>s.row===row)?.tier}>
                <span className="mono">{row}</span>
                {seats.filter(s=>s.row===row).map(s=><button key={s.id} className="real-seat" type="button"
                  data-seat-id={s.id} data-section={s.number<=7?'left':'right'} disabled={s.status==='taken'} aria-pressed={picked.includes(s.id)}
                  aria-label={'Seat '+s.id+(s.status==='taken'?', booked':'')} onClick={()=>choose(s.id)}>{String(s.number).padStart(2,'0')}</button>)}
              </div>)}
            </div>
            <p className="console-note">Classic A–G {money(200)} · Recliners H–I {money(350)} · Up to 6 seats</p>
            <p className="booking-notice" role="status">{notice}</p>
            </div>
            <footer className="booking-checkout">
              <div aria-live="polite"><span className="mono">{picked.length?picked.join(', '):'No seats selected'}</span><strong>{money(total)}</strong></div>
              <div className="booking-checkout-actions">
                <button type="button" className="booking-action" disabled={!picked.length} onClick={()=>{
                  const next=focused?null:picked.at(-1)??null;
                  setFocused(next);
                  if(next&&status!=='ready')setRequested(true);
                }}>{focused?'Back to hall':'Seat view'+(picked.length?' · '+picked.at(-1):'')}</button>
                <button type="button" className="tk" disabled={!picked.length} onClick={()=>setConfirmed(true)}>Continue <span aria-hidden="true">→</span></button>
              </div>
            </footer>
          </>}
        </section>
        <section className="booking-view-panel" aria-label="Live seat preview">
          <div className="booking-view-window">
            <div className="booking-live-canvas" data-mode={status} data-camera={focused??'overview'} ref={host}/>
            {status!=='ready'&&<div className="booking-view-overlay">
              <p>{status==='loading'?'Preparing the live view…':status==='error'?'The 3D preview couldn’t load. You can still book below.':'See the screen at eye level before you continue.'}</p>
              {status!=='loading'&&<button type="button" className="booking-action" onClick={()=>setRequested(true)}>{status==='error'?'Retry 3D view':'Open 3D view'}</button>}
            </div>}
          </div>
        </section>
      </div>
    </main>
  );
}

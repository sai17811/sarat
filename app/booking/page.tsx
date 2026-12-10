import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SeatBooking } from '@/components/ui/SeatBooking';
import './booking.css';

export const metadata:Metadata={title:'Choose your seats · Sarathi Cinemas'};

export default function BookingPage(){
  return <Suspense fallback={<main className="seat-booking"><h1>Choose your seats</h1></main>}><SeatBooking /></Suspense>;
}

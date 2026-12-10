'use client';

import { BookButton } from './BookButton';

export function Header() {
  return (
    <header className="top">
      <a className="brand" href="#r1" aria-label="Sarathi Cinemas home">
        <span className="te" aria-hidden="true">సారథి</span>
        <span className="en"><b>Sarathi</b><span className="mono">Cinemas · Rajahmundry</span></span>
      </a>
      <nav aria-label="Main">
        <a className="mono" href="#r2">Movies</a>
        <a className="mono" href="#r3">Experience</a>
        <a className="mono" href="#r6">Events</a>
        <a className="mono" href="#r7">Visit</a>
        <BookButton className="tk sm">Book seats</BookButton>
      </nav>
    </header>
  );
}

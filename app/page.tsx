import Link from 'next/link';
import runAdCard from './run-ad-card.module.css';
import { BookButton, ReclinerButton } from '@/components/ui/BookButton';
import { EventsForm } from '@/components/ui/EventsForm';
import { Header } from '@/components/ui/Header';
import { CinemaOpening } from '@/components/ui/CinemaOpening';
import { Poster } from '@/components/ui/Poster';
import { Rail } from '@/components/ui/Rail';
import { ScrollManager } from '@/components/ui/ScrollManager';
import { Showtimes } from '@/components/ui/Showtimes';
import { Ticket } from '@/components/ui/Ticket';
import { Tooltip } from '@/components/ui/Tooltip';

// Server-rendered page: all copy is real HTML for SEO and instant paint.
// Interactive islands are small client components; the 3D loads last.
export default function Home() {
  return (
    <>
      <Tooltip />
      <Rail />
      <Header />
      <ScrollManager />

      <main className="live-journey">
        <section className="reel hero cinema-home" id="r1" data-reel="Opening">
          <div className="cinema-grid unified-grid">
            <div className="cinema-copy">
              <p className="slate mono">Prasaditya Mall · Rajahmundry</p>
              <h1><span><i>Sarathi</i></span><span><i>Cinemas</i></span></h1>
              <div className="sub mono"><span>6 screens</span><span>Barco laser</span><span>Dolby Atmos</span></div>
              <p>See the screen from your seat before you book.</p>
              <div className="ctas">
                <BookButton className="tk">Choose seats</BookButton>
                <Link className="link" href="/run-ad">Run Ad</Link>
                <a className="link" href="#r2">See showtimes ↓</a>
              </div>
              <span className="prototype-note mono">Demo experience</span>
            </div>
            <CinemaOpening />
          </div>
        </section>

        <section className={runAdCard.section} aria-labelledby="run-ad-card-title">
          <article className={runAdCard.card}>
            <div>
              <p className={runAdCard.label}>Advertise at Sarathi · Interactive demo</p>
              <h2 className={runAdCard.title} id="run-ad-card-title">Your ad on the big screen.</h2>
              <p className={runAdCard.description}>Choose a clip and see how your video looks in the virtual auditorium.</p>
            </div>
            <Link className={`tk ${runAdCard.action}`} href="/run-ad">Run Ad <span aria-hidden="true">→</span></Link>
          </article>
        </section>

        <section className="reel" id="r2" data-reel="Now showing">
          <Ticket reel="02 / Now showing" tag="Demo showtimes">
            <div className="nowgrid premiere-programme">
              <Poster />
              <div className="film-title">
                <p className="chapter-kicker mono">Featured screening</p>
                <h2>Aakasamlo<br className="movie-title-break" /> Oka Tara</h2>
                <p className="meta mono">Telugu · 2D · Dolby Atmos</p>
              </div>
              <div className="film-schedule">
                <p className="chapter-kicker mono">Choose a date &amp; showtime</p>
                <Showtimes />
              </div>
            </div>
            <p className="note mono premiere-note">Sample showtimes · No tickets or payments</p>
          </Ticket>
        </section>

        <section className="reel r" id="r3" data-reel="Experience">
          <Ticket reel="03 / The experience" tag="Inside the cinema">
            <h2>The room changes the film.</h2>
            <p>Scroll for a full turn through the auditorium, from the upper aisle to the front row and back.</p>
            <div className="specs">
              <div><b>Barco laser</b><span>Brighter, sharper picture with deeper blacks.</span></div>
              <div><b>Dolby Atmos</b><span>Sound that moves around and above you.</span></div>
              <div><b>Harkness screens</b><span>Silver screens with even brightness, front row to back.</span></div>
              <div><b>6 screens</b><span>1,428 seats under one roof.</span></div>
            </div>

          </Ticket>
        </section>

        <section className="reel" id="r4" data-reel="Recliners">
          <Ticket reel="04 / Recliners" tag="Back rows">
            <h2>Settle into the back row.</h2>
            <p>More room to stretch out, with the whole screen in view. See the view before choosing your seat.</p>
            <ReclinerButton />

          </Ticket>
        </section>

        <section className="reel r" id="r5" data-reel="Our story">
          <Ticket reel="05 / Our story" tag="Est. 1937">
            <h2>A story that started in 1937.</h2>
            <ol className="tl">
              <li><b>1937</b><span>Sarathi Films is founded. It goes on to produce classics like Mala Pilla and Rojulu Marayi.</span></li>
              <li><b>1956</b><span>Sri Sarathi Studios opens in Ameerpet as Hyderabad&apos;s first film studio.</span></li>
              <li><b>1959</b><span>Maa Inti Mahalakshmi, the first Telugu film shot entirely in Hyderabad, is made here.</span></li>
              <li><b>Today</b><span>Six laser screens at Prasaditya Mall bring that legacy to Rajahmundry.</span></li>
            </ol>
          </Ticket>
        </section>

        <section className="reel" id="r6" data-reel="Events">
          <Ticket reel="06 / Private screenings" tag="Whole-screen hire">
            <div className="event-layout">
              <div><h2>The whole screen, for your guests.</h2>
                <p>Birthdays, team outings, college events and private premieres.</p>
                <p className="chapter-kicker mono">Demo form · No enquiry is sent</p>
              </div>
              <EventsForm />
            </div>
          </Ticket>
        </section>

        <section className="reel r" id="r7" data-reel="Visit">
          <Ticket reel="07 / Plan your visit" tag="Rajahmundry">
            <h2>See you at the movies.</h2>
            <div className="visit-layout">

            <div className="visit-copy"><div className="facts">
              <span><b>Prasaditya Mall</b>, Survey # 201/1/1A, AVA Road, Rajahmundry, AP 533107</span>
              <span><b>Mall hours:</b> Mon–Sun, 11:00 AM – 11:00 PM (show timings vary)</span>
              <span><b>Mall reception:</b> +91 883 244 3555</span>
            </div>
            <div className="cinema-bottom-actions">
              <BookButton className="tk">Choose seats</BookButton>
              <a className="link" href="#r1">Back to the opening ↑</a>
              <a className="link" href="https://www.google.com/maps/search/?api=1&query=Prasaditya+Mall+Rajahmundry">Directions ↗</a>
            </div>
            </div></div>
            <div className="fine mono"><span>Promoted by Sri Sarathi Studios</span><span>Built by EaseU Technologies</span></div>
          </Ticket>
        </section>
      </main>

    </>
  );
}

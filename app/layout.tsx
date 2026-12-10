import type { Metadata, Viewport } from 'next';
import './local-fonts.css';
import './globals.css';
import './premiere.css';
import './live-tour.css';

export const metadata: Metadata = {
  title: 'Sarathi Cinemas · Prasaditya Mall, Rajahmundry',
  description: 'Six laser screens with Dolby Atmos and recliners at Prasaditya Mall, Rajahmundry. Explore the auditorium, view sample showtimes, and preview a seat.',
};

export const viewport: Viewport = { themeColor: '#0B0908', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Run Ad · Sarathi Cinemas',
  robots: { index: false, follow: false },
};

export default function RunAdPage() {
  return (
    <main style={{ minHeight: '100svh', height: '100svh', display: 'flex', flexDirection: 'column', background: '#110c0d' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 12px', borderBottom: '1px solid #49342a', padding: 'max(10px, env(safe-area-inset-top)) clamp(12px, 4vw, 36px) 8px' }}>
        <Link href="/" className="brand" aria-label="Sarathi Cinemas home">
          <span className="te" lang="te">సారథి</span>
          <span className="en"><b>Sarathi</b><span className="mono">Cinemas · Rajahmundry</span></span>
        </Link>
        <nav aria-label="Cinema actions" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Link href="/booking" className="link" style={{ padding: '12px 8px', whiteSpace: 'nowrap' }}>Choose seats</Link>
          <Link href="/run-ad" aria-current="page" className="tk sm" style={{ whiteSpace: 'nowrap' }}>Run Ad</Link>
        </nav>
      </header>
      <iframe
        src="/sarathi-ad-preview.html"
        title="Sarathi Run Ad demo"
        style={{ display: 'block', width: '100%', flex: '1 1 auto', minHeight: 0, border: 0 }}
      />
    </main>
  );
}

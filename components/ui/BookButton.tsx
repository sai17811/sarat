import type { ReactNode } from 'react';
import Link from 'next/link';

export function BookButton({className,children}:{className:string;children:ReactNode}) {
  return <Link className={className} href="/booking">{children}</Link>;
}

export function ReclinerButton() {
  return <Link className="tk" href="/booking?section=recliners">Pick a recliner</Link>;
}

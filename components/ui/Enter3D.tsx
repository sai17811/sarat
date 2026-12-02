'use client';

import { useStore } from '@/lib/store';

export function Enter3D() {
  const lite = useStore(s => s.lite);
  const failed = useStore(s => s.glFailed);
  const ready = useStore(s => s.ready);
  if (failed) return <span role="status">2D seat map available</span>;
  if (!lite) return ready ? null : <span role="status">Opening the 3D hall…</span>;
  return <button type="button" className="link" onClick={() => useStore.getState().enter3d()}>Explore the hall in 3D ↗</button>;
}

'use client';

import dynamic from 'next/dynamic';
import { Component, type ReactNode } from 'react';
import { useStore } from '@/lib/store';

const Experience = dynamic(() => import('./Experience'), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { useStore.getState().setGlFailed(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function ExperienceLoader() {
  const enabled = useStore(s => !s.lite && !s.glFailed);
  return enabled ? <SceneBoundary><Experience /></SceneBoundary> : null;
}

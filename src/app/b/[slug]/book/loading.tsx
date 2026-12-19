'use client';
import { useContext, useLayoutEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { BookSkeleton, panelFor } from '../BookSkeleton';
import { markShimmer } from '../bookMove';
import { StepsHint } from './hint';

/** Shown straight away when a client taps a service or Book now, so the move into the booking steps never waits on the server.
 *  The whole step shows in placeholder grey, easing in, until the real step fades in over it. */
export default function Loading() {
  const q = useSearchParams();
  // Extras add a step and a service only one person does drops one. The page sends the count, so it is right from the first frame.
  const hint = useContext(StepsHint);
  const id = q?.get('service') ?? '';
  const steps = (id && hint?.[id]) || 5;
  useLayoutEffect(() => { markShimmer(performance.now()); }, []);
  return <BookSkeleton steps={steps} panel={panelFor(!!id, !!q?.get('staff'))} />;
}

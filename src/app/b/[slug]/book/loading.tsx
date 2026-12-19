'use client';
import { useLayoutEffect } from 'react';
import { BookSkeleton } from '../BookSkeleton';
import { markShimmer } from '../bookMove';

/** Shown straight away when a client taps a service or Book now, so the move into the booking steps never waits on the server.
 *  The whole step shows in placeholder grey, easing in, until the real step fades in over it. */
export default function Loading() {
  useLayoutEffect(() => { markShimmer(performance.now()); }, []);
  return <BookSkeleton />;
}

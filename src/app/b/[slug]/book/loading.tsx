'use client';
import { useLayoutEffect } from 'react';
import { BookSkeleton } from '../BookSkeleton';
import { markShimmer } from '../bookMove';

/** Shown straight away when a client taps a service or Book now, so the move into the booking steps never waits on the server.
 *  Opened from the salon's page it has already slid in there; here it just stays put until the real step fades in over it. */
export default function Loading() {
  useLayoutEffect(() => { markShimmer(performance.now()); }, []);
  return <BookSkeleton />;
}

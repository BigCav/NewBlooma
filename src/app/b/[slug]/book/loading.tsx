'use client';
import { useLayoutEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { BookSkeleton } from '../BookSkeleton';
import { markShimmer } from '../bookMove';
import { readPre } from './pick';

/** Shown straight away when a client taps a service or Book now, so the move into the booking steps never waits on the server.
 *  The whole step shows in placeholder grey, easing in, until the real step fades in over it. */
export default function Loading() {
  const sp = useParams<{ slug: string }>();
  const q = useSearchParams();
  // A service with extras adds a step: the menu the salon page left behind says whether it has any.
  const [steps, setSteps] = useState(5);
  useLayoutEffect(() => {
    markShimmer(performance.now());
    const pre = sp?.slug ? readPre(String(sp.slug)) : null;
    const id = q?.get('service') ?? '';
    if (id && pre?.addons?.some((a) => a.parents.includes(id))) setSteps(6);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <BookSkeleton steps={steps} />;
}

'use client';
import { useLayoutEffect, useSyncExternalStore } from 'react';
import { kept } from '../returning';
import { AcctSkeleton, markSkel } from './Skeleton';

const none = () => () => {};
/** Shown straight away when Sign in or the account button is tapped, so the move never waits on the server. It draws the signed-in page
 *  when the salon page knew the person was signed in, and the sign-in page otherwise. */
export default function Loading() {
  const signedIn = useSyncExternalStore(none, () => kept('acct-in') === '1', () => false);
  useLayoutEffect(() => { markSkel(signedIn); }, [signedIn]);
  return <AcctSkeleton signedIn={signedIn} />;
}

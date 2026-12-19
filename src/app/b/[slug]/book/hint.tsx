'use client';
import { createContext, type ReactNode } from 'react';

/** For each service the booking can open on, how many steps it opens with (when that is not the usual 5), sent with the page itself,
 *  so the loading screen shows the right number of steps from its first frame, even on a link opened directly. */
export const StepsHint = createContext<Record<string, number> | null>(null);

export function StepsHintProvider({ steps, children }: { steps: Record<string, number>; children: ReactNode }) {
  return <StepsHint.Provider value={steps}>{children}</StepsHint.Provider>;
}

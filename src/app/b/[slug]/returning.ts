// Coming back to a salon's page from its booking steps. The page, the team profile that was open, the tab, the categories opened with
// "Show all" and how far down the person had scrolled are all put back as they were, and the page slides back in. Booking marks itself
// open in sessionStorage ("bk-open") and the salon page reads that mark when it draws (see BookFlow and ProfileView).

/** Read a kept value; null when there is none or storage is off (private mode). */
export const kept = (k: string): string | null => { try { return sessionStorage.getItem(k); } catch { return null; } };
/** Keep a value for the way back, or drop it with null. */
export const keep = (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* private mode */ } };
/** True while this salon's page is drawing on the way back from its booking steps (before ProfileView clears the mark). */
export const returning = (slug: string) => kept('bk-open') === slug || kept('bk-back') === slug;

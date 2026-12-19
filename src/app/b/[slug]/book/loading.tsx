import { BookSkeleton } from '../BookSkeleton';

/** Shown straight away when a client taps a service or Book now, so the move into the booking steps never waits on the server. */
export default function Loading() {
  return <BookSkeleton />;
}

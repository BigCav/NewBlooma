// Temporary page to check the reply page's look on a preview. Never merged.
import { ReplyView } from '../../reply/[token]/ReplyView';
export const metadata = { robots: { index: false } };
export default function Page() {
  return <ReplyView token="demo" salon="Cavco" first="Cav" context="About your Coloring + Haircut on Mon 21 Dec, 10:45am." thread={[{ mine: true, text: 'Hi Cav, your Haircut + Coloring is now on Mon 21 Dec at 10:45am with Cav, instead of Mon 21 Dec at 11:00am. If that does not suit, please reply and we will find another time.', at: 'Sun 20 Dec, 6:03pm' }]} />;
}

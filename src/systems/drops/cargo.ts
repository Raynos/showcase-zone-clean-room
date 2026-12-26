import type { State } from '../state';
import { ITEMS } from '../../data/items';

/** A manifest is delivered in the same save as the event flag. No transient
 * loot orbs can get stranded by a full stack, a warp, or quitting on level-up. */
export function deliver(st: State, scrip: number, cargo: Record<string, number>) {
  let sold = 0;
  for (const [id, n] of Object.entries(cargo)) {
    const room = st.count(id) || st.packUsed < st.packSize;
    const added = room ? st.addItem(id, n) : 0;
    if (added < n) sold += (n - added) * ITEMS[id].value;
  }
  st.addScrip(scrip + sold);
  if (sold) st.events.emit('log', { text: `Surplus cargo sold for ${sold} scrip.`, kind: 'loot' });
  return scrip + sold;
}

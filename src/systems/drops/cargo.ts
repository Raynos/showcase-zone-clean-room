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

export const TITAN_BOX = { scrip:2500, parts:{ core:4, cell:5, lens:5, kit:4, cog:1 } };

/** Only a newly earned waybill travels to Brask. Never infer unpaid
 * freight from a missing flag on an imported character. */
export function unclaimedBox(st: State) {
  return !!st.flag('titan_manifest') && !!st.flag('titan_dead') && !st.flag('titan_chest');
}

/** Inside the chest or quest reward transaction, including overflow. */
export function claimTitanBox(st: State) {
  if (st.flag('titan_chest')) return 0;
  st.setFlag('titan_chest');
  st.setFlag('titan_manifest',0);
  return deliver(st,TITAN_BOX.scrip,TITAN_BOX.parts);
}

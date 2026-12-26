import { ITEMS } from '../../data/items';
import { QUESTS } from '../../data/quests';
import type { State } from '../../systems/state';
import { btn, scripHtml, type Host } from './common';

type Stock = [string, number][];
const collections = QUESTS.flatMap(q => q.objectives.flatMap(o =>
  o.take && o.on.startsWith('collect:') ? [{ q, id: o.on.slice(8), need: o.n }] : []));

// Always derive reservations from live stock. A prior sale, abandonment
// or hand-in must never leave a phantom reservation in the pack.
const jobs = (st: State) => collections.filter(({ q }) => {
  const saved = st.d.quests[q.id];
  return saved && saved.state !== 'done';
});
export const stockSignature = (st: State) => jobs(st).map(j => j.q.id).join(',');
export const sellable = (id: string) => {
  const d = ITEMS[id];
  return !!d && d.value > 0 && d.kind !== 'quest' && d.kind !== 'key';
};

export function stockNote(st: State, id: string) {
  return jobs(st).filter(j => j.id === id).map(({ q, need }) =>
    `<small>Keep ${need} for ${q.name} · ${Math.max(0, st.count(id) - need)} spare</small>`).join('');
}

export function stockWarning(st: State, parts: Stock) {
  return jobs(st).map(({ q, id, need }) => {
    const used = parts.find(([key]) => key === id)?.[1] ?? 0;
    const left = st.count(id) - used;
    if (!used || left >= need) return '';
    const back = st.count(id) >= need && q.items?.find(([key]) => key === id)?.[1];
    return `<small>${q.name} · Leaves ${left} of ${need} ${ITEMS[id].name}.${back ? ' Hand in first to get ' + back + ' back.' : ''}</small>`;
  }).join('');
}

function surplus(st: State): Stock {
  const reserved = jobs(st);
  const parts: Stock = [];
  for (const id of Object.keys(st.d.inv)) {
    if (!sellable(id) || ITEMS[id].kind !== 'salvage' || ITEMS[id].rarity === 'epic') continue;
    const n = st.count(id) - reserved.reduce((sum, j) => sum + (j.id === id ? j.need : 0), 0);
    if (n > 0) parts.push([id, n]);
  }
  return parts;
}
const value = (stock: Stock) => stock.reduce((sum, [id, n]) => sum + n * ITEMS[id].value, 0);
export function bulkSaleRow(st: State) {
  const price = value(surplus(st));
  return `<div class="pn-row bev sellall"><div class="grow"><b>Sell spare salvage</b><small>Keeps job stock, kits, bolts and epic parts</small></div>${btn(scripHtml(price), 'sellall', '', 'buy sm' + (price ? '' : ' off'))}</div>`;
}

// One pending quote per open counter. Never silently substitute another
// stack or quantity if loot arrives while the confirmation is open.
export function counter(host: Host) {
  const g = host.game, st = g.state;
  let active = true, pending = false;
  function spend(parts: Stock, title: string, commit: () => void, sale?: { confirm: boolean }) {
    if (!active || pending) return;
    const valid = () => parts.every(([id, n]) => n > 0 && st.count(id) >= n);
    if (!valid()) { g.sfx('ui_deny'); return; }
    const risk = stockWarning(st, parts);
    if (!risk && !sale?.confirm) { commit(); return; }
    pending = true;
    const before = parts.map(([id]) => st.count(id));
    void host.confirm(title + risk, risk ? (sale ? 'Sell anyway' : 'Fit anyway') : 'Sell', 'Cancel', !!risk).then(ok => {
      pending = false;
      if (!ok || !active) return;
      if (!valid() || parts.some(([id], i) => st.count(id) !== before[i]) || stockWarning(st, parts) !== risk) {
        g.sfx('ui_deny');
        void host.notice('Stock changed', 'Check the new quantities and try again.');
        return;
      }
      commit();
    });
  }
  function sell(action: string, id: string) {
    const bulk = action === 'sellall';
    if (!bulk && !sellable(id)) { g.sfx('ui_deny'); return; }
    const parts: Stock = bulk ? surplus(st) : [[id, action === 'sellstack' ? st.count(id) : 1]];
    const total = value(parts);
    if (!total) { g.sfx('ui_deny'); return; }
    const list = parts.map(([key, n]) => `${n} × ${ITEMS[key].name}`).join(' · ');
    const rare = parts.some(([key]) => ITEMS[key].rarity === 'rare' || ITEMS[key].rarity === 'epic');
    const prompt = `Sell for ${total.toLocaleString('en-US')} scrip?<small>${list}</small>` +
      (bulk ? '<small>Active job stock stays in your pack.</small>' : '') +
      (parts.some(([key]) => key === 'core') ? '<small>Forge tiers 5 and 6 use Logic Cores.</small>' : '');
    spend(parts, prompt, () => {
      st.commitReward(() => {
        for (const [key, n] of parts) st.removeItem(key, n);
        st.addScrip(total);
      });
      g.sfx('ui_buy');
      g.hud.toast(bulk ? 'Spare salvage sold' : 'Sold ' + list, 'loot', `+${total} Scrip`);
    }, { confirm: bulk || rare });
  }
  return { sell, spend, dispose() { active = false; } };
}

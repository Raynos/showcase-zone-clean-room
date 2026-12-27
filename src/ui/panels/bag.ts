import { bulkSaleRow, counter, sellable, stockNote, stockSignature } from './trade';
import { kitEffect } from '../../data/upgrades';
import { ITEMS, RARITY_COLOR } from '../../data/items';
import { TRAITS, tuningQuote, type TraitId } from '../../data/traits';
import { WEAPONS } from '../../data/weapons';
import type { WeaponId } from '../../entities/humanoid/types';
import { icon } from '../icons';
import { makeWardrobe, mountRook, turnState } from './wardrobe';
import { slotButtons, weaponBar, weaponComparison, weaponTraits } from './inspection';
import { keyFor } from '../bindings';
import { btn, reveal, cap, itemTile, scripHtml, weaponRarity, weaponTile, type PanelSpec } from './common';

const KIND_ORDER = ['consumable', 'ammo', 'salvage', 'quest', 'key', 'trophy'];
const KIND_LABEL: Record<string, string> = { salvage: 'Salvage', consumable: 'Consumable', ammo: 'Crossbow ammo', quest: 'Quest item', trophy: 'Trophy', key: 'Key item' };
const KIND_USE: Record<string, string> = { salvage: 'Pim turns it into upgrades; Voss and Pim buy it', ammo: 'Crossbow · Equip Cycle Ammo in Loadout', quest: 'Kept for a quest; cannot be sold', key: 'Opens something; cannot be sold', trophy: 'A keepsake' };
const RARITY_RANK: Record<string, number> = { common: 0, uncommon: 1, rare: 2, epic: 3 };
const SORTS = ['type', 'rarity', 'value'] as const;
const SORT_LABEL: Record<string, string> = { type: 'Type', rarity: 'Rarity', value: 'Value' };
let sortBy: typeof SORTS[number] = 'type';

/** The pack: item grid + detail sheet, and a Gear tab for weapons. With {sell:true} it becomes the vendor's buy-back counter. */
export const bagPanel: PanelSpec = {
  title: 'Pack', icon: 'bag', scrip: true, cls: 'equipment pack',
  make(host, arg) {
    const g = host.game, st = g.state, sell = !!arg?.sell;
    const wear = makeWardrobe(host), angle = turnState();
    let sel: string | null = arg?.item ?? null, sig = '', tab: 'items' | 'gear' | 'wear' = !sell && ['gear', 'wear'].includes(arg?.tab) ? arg.tab : 'items';
    if (sell) host.setTitle('Sell Salvage', 'coin');
    const ids = () => Object.keys(st.d.inv).filter((k) => st.d.inv[k] > 0 && ITEMS[k]).sort((a, b) => {
      const A = ITEMS[a], B = ITEMS[b];
      const kind = KIND_ORDER.indexOf(A.kind) - KIND_ORDER.indexOf(B.kind), rar = RARITY_RANK[B.rarity] - RARITY_RANK[A.rarity];
      const val = B.value * st.count(b) - A.value * st.count(a);
      return (sortBy === 'rarity' ? rar || kind : sortBy === 'value' ? val || rar : kind || rar) || A.name.localeCompare(B.name);
    });
    // side by side (landscape, wide), the detail column is always on screen: show the first item rather than an empty column
    const wide = () => matchMedia('(min-width: 700px), (orientation: landscape)').matches;
    const trade = counter(host);
    const kitWait = () => Math.ceil(g.combat?.potionCd ?? 0);
    const signature = () => tab + sortBy + st.up('kitcap') + stockSignature(st) + JSON.stringify(st.d.inv) + st.packSize + (sel ?? '') + st.d.loadout.join() + st.d.active + st.d.weapons.length + JSON.stringify(st.d.grind?.tunes ?? []) + (st.d.hp >= st.maxHp ? 'f' : 'h') + (sel === 'kit' ? kitWait() : '');

    let touch = g.hud.touchUi;
    const kitUse = () => {
      if (sell) return 'Use from the Pack to restore health';
      const mounted = g.player.mode?.name === 'ride' || g.player.mode?.name === 'board';
      if (!touch) return `Use here or press ${keyFor('potion')} in play`;
      return mounted ? 'Use here or choose Heal Kit in the wheel' : 'Use here or tap the flask on foot';
    };
    const itemsTab = () => {
      const list = ids(), size = Math.max(st.packSize, list.length);
      if (sel && !st.count(sel)) sel = null;
      if (!sel && wide()) sel = list[0] ?? null;
      let h = `<div class="bag-bar"><div class="pn-cap"><span>${icon('bag', 14)} ${st.packUsed} / ${st.packSize} slots</span><div class="pn-bar"><i style="transform:scaleX(${Math.min(1, st.packUsed / st.packSize)})"></i></div></div>`;
      h += list.length > 1 ? btn(`${icon('swap', 15)}<b>${SORT_LABEL[sortBy]}</b>`, 'sort', '', 'sm ghost', 'aria-label="Sort"') : '';
      h += '</div>';
      if (sell) h += bulkSaleRow(st);
      if (!list.length) {
        h += `<div class="pn-empty"><div class="ei">${icon('bag', 40, 1.6)}</div><b>Pack is empty</b><span>Robots drop salvage when they pop. Voss sells repair kits and bolts in Brasswick.</span></div>`;
        host.body.innerHTML = h;
        host.setFoot('');
        return;
      }
      h += '<div class="pn-grid">';
      for (let i = 0; i < size; i++) h += i < list.length ? itemTile(list[i], st.count(list[i]) > 1 ? st.count(list[i]) : '', { sel: list[i] === sel, act: 'pick', dim: sell && !sellable(list[i]) }) : '<div class="pn-it empty"></div>';
      h += '</div>';
      host.body.innerHTML = h;
      if (!sel) { host.setFoot(`<div class="pn-hint">${sell ? 'Select an item to sell it' : 'Select an item for details'}</div>`); return; }
      const d = ITEMS[sel], n = st.count(sel), col = RARITY_COLOR[d.rarity];
      let acts = '';
      if (d.id === 'kit' && !sell) {
        const why = st.d.hp >= st.maxHp ? 'Health is full' : kitWait() > 0 ? `Ready in ${kitWait()}s` : '';
        acts += btn(`Use${why ? '<small class="why">'+why+'</small>' : ''}`, 'use', sel, 'pri' + (why ? ' off' : ''));
      }
      if (sellable(sel)) {
        if (sell) { acts += btn(`Sell 1 ${scripHtml(d.value, 13)}`, 'sell', sel, ''); if (n > 1) acts += btn(`Sell ${n} ${scripHtml(d.value * n, 13)}`, 'sellstack', sel, 'pri'); }
        else acts += btn('Sell<small class="why">At Voss or Pim</small>', 'nosell', sel, 'off');
      }
      const kv = `<div class="pn-kv"><div><span>In pack</span><b>${n} / ${d.stack}</b></div>${d.value > 0 ? `<div><span>Sells for</span><b>${scripHtml(d.value, 12)} each${n > 1 ? ` · ${scripHtml(d.value * n, 12)} all` : ''}</b></div>` : ''}<div><span>Use</span><b class="t-wrap"${d.id === 'kit' ? ' data-kit-use' : ''}>${d.id === 'kit' ? kitUse() : KIND_USE[d.kind] ?? ''}</b></div></div>`;
      host.setFoot(`<div class="pn-detail">${itemTile(sel, null, { size: 40 })}<div class="grow"><div class="dn" style="color:${col}">${d.name}${n > 1 ? ` <em>×${n}</em>` : ''}</div>
        <div class="dk">${d.rarity} · ${KIND_LABEL[d.kind] ?? d.kind}${d.value > 0 ? ` · ${scripHtml(d.value, 12)}` : ''}</div><div class="dd">${sel === 'kit' ? kitEffect(st.up('kitcap')) : d.desc}</div>${stockNote(st, sel)}</div></div>${kv}${acts ? `<div class="pn-acts">${acts}</div>` : ''}`);
    };

    const gearTab = () => {
      const own = st.d.weapons, inHand = st.d.loadout[st.d.active] ?? st.d.loadout[0];
      if (sel && !own.includes(sel as WeaponId)) sel = null;
      if (!sel) sel = inHand;
      const offer = st.d.grind?.tunes[0];
      let h = '';
      if (offer) {
        const fitted = st.d.wtraits?.[offer.weapon];
        const next = TRAITS[offer.trait];
        const { count, fit, sell: payout } = tuningQuote(st.d.level, offer.copies);
        const old = fitted && TRAITS[fitted as TraitId];
        h += `<div class="pn-sec">Pending tuning<em>${WEAPONS[offer.weapon as WeaponId].name}</em></div>
          <div class="pn-row"><div class="grow"><b>${next.name}${fit ? ' ×' + count : ''}</b><small>${next.desc}</small></div></div>
          ${old ? `<div class="pn-row"><div class="grow"><b>Fitted · ${old.name}</b><small>${old.desc}</small></div></div>` : ''}
          <div class="pn-acts tune-choice">
            ${btn(fit ? 'Fit one ' + scripHtml('+' + fit) : 'Fit tuning', 'tune-fit', '', 'pri')}
            ${btn((fit ? 'Sell all ' : 'Sell spare ') + scripHtml('+' + payout), 'tune-sell')}
          </div>`;
      }
      h += `<div class="pack-rack"><div class="rack-preview"><div class="rook-view"></div><div class="turn-note">${icon('swap',16)} Drag to turn</div></div>
        <div class="rack-list"><div class="pn-cap"><span>${icon('sword', 14)} ${own.length} weapon${own.length === 1 ? '' : 's'}</span></div>`;
      for (const id of own) {
        const w = WEAPONS[id], slot = st.d.loadout[0] === id ? 1 : st.d.loadout[1] === id ? 2 : 0;
        const badge = slot ? `<i class="eq pn-tag ${id === inHand ? 'warm' : 'cy'}">${slot}</i>` : '';
        const status = id === inHand ? 'In hand' : slot ? 'Slot ' + slot : 'Power ' + w.power;
        h += `<div class="rack-option${id === sel ? ' picked' : ''}" data-a="pick" data-v="${id}" title="${w.name} · Power ${w.power}">
          ${weaponTile(id,{level:w.level,badge})}<span>${w.name}<small>${status}</small></span></div>`;
      }
      if (own.length === 1) h += '<div class="pn-note">Earn a second weapon on a job or buy one from Voss.</div>';
      h += '</div></div>';
      const top = host.body.scrollTop;
      host.body.innerHTML = h;
      mountRook(host.body.querySelector<HTMLElement>('.rook-view')!, g, { weapon: sel as WeaponId },angle);
      host.body.scrollTop = top;
      if (!sel) { host.setFoot('<div class="pn-hint">Select a weapon to compare it with the one in hand</div>'); return; }
      const w = WEAPONS[sel as WeaponId], r = weaponRarity(w.level), col = RARITY_COLOR[r];
      host.setFoot(`<div class="rack-facts"><div class="pn-detail">${weaponTile(sel,{level:w.level})}
        <div class="grow"><div class="dn" style="color:${col}">${w.name}</div>
          <div class="dk">${r} · ${cap(w.kind)} · Level ${w.level}</div></div></div>
        ${weaponComparison(st,w.id)}
        <p>${w.desc}</p>${weaponTraits(st,w.id)}${weaponBar(st,w.id,true)}</div><div class="pn-acts">${slotButtons(st,w.id,false)}</div>`);
      if (!offer) reveal(host.body,host.body.querySelector('.rack-option.picked'));
    };

    const render = () => {
      if (!sell) host.setTabs([{ id: 'items', label: 'Items' }, { id: 'gear', label: st.d.grind?.tunes.length ? 'Gear (' + st.d.grind.tunes.length + ')' : 'Gear' }, { id: 'wear', label: 'Wear', ic: 'trophy' }], tab);
      if (tab === 'wear') wear.render(); else if (tab === 'gear') gearTab(); else itemsTab();
      sig = signature();
    };
    return {
      dispose: trade.dispose,
      render,
      update(dt) {
        if (touch !== g.hud.touchUi) {
          touch = g.hud.touchUi;
          const hint = host.foot.querySelector('[data-kit-use]');
          if (hint) hint.textContent = kitUse();
        }
        if (tab === 'wear') wear.update?.(dt);
        else if (signature() !== sig) render();
      },
      act(a, v, el) {
        if (a === 'tab') { tab = v as 'items' | 'gear' | 'wear'; sel = null; host.body.scrollTop = 0; render(); }
        else if (tab === 'wear') wear.act?.(a, v, el);
        else if (a === 'tune-fit' || a === 'tune-sell') { g.grind.chooseTune(a === 'tune-fit'); render(); }
        else if (a === 'pick') { sel = sel === v ? null : v; g.sfx('ui_click'); render(); host.foot?.scrollTo?.(0,0); }
        else if (a === 'sort') { sortBy = SORTS[(SORTS.indexOf(sortBy) + 1) % SORTS.length]; g.sfx('ui_click'); render(); }
        else if (a === 'equip0' || a === 'equip1') { st.equip(v as WeaponId, a === 'equip0' ? 0 : 1); g.sfx('ui_equip'); render(); }
        else if (a === 'use' && sel === 'kit' && !sell) {
          g.combat.usePotion();
          render();
        } else if (sell && (a === 'sell' || a === 'sellstack' || a === 'sellall')) trade.sell(a, v);
      },
    };
  },
};

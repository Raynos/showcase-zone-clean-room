import { ITEMS } from '../../data/items';
import { OUTPOSTS } from '../../data/outposts';
import { QUESTS } from '../../data/quests';
import { fieldWork, viewJob } from './quests';
import { bulkSaleRow, counter, sellable, stockNote, stockSignature, stockWarning } from './trade';
import { UPGRADES, kitEffect, type UpgradeDef } from '../../data/upgrades';
import { forgeMult, playerMaxHp, playerMaxEnergy } from '../../data/balance';
import { AMMO, WEAPONS, WEAPON_ORDER, skillLoadout, type AmmoId } from '../../data/weapons';
import type { WeaponId, WeaponKind } from '../../entities/humanoid/types';
import { icon } from '../icons';
import { clockRow, confirmClock, mountRook } from './wardrobe';
import { art, btn, itemTile, pips, scripHtml, weaponTile, type Host, type PanelSpec } from './common';

const UP_ART: Record<string, string> = { forge: 'hammer', armor: 'plate', cell: 'cell', lens: 'lens', boots: 'boots', kitcap: 'kit' };

function lockPrice(level: number, price: number) {
  return `<div class="lockd">${icon('lock', 14)}Level ${level}${scripHtml(price, 12)}</div>`;
}

const KINDS: WeaponKind[] = ['sword', 'spear', 'bow', 'crossbow', 'rifle'];
const KIND_NAME: Record<string, string> = { sword: 'Swords', spear: 'Spears', bow: 'Bows', crossbow: 'Crossbows', rifle: 'Rifles' };
interface Supply { id: string; n: number; price: number; level: number }
const SUPPLIES: Supply[] = [
  { id: 'kit', n: 1, price: 12, level: 1 },
  ...(['bolt_shock', 'bolt_blast', 'bolt_pierce'] as AmmoId[]).map((a) => ({ id: a, n: 10, price: AMMO[a].price * 10, level: 5 })),
];

/** Armourer Voss: weapons unlocked by level, plus kits and special bolts. */
export const shopPanel: PanelSpec = {
  title: 'Armoury', icon: 'sword', scrip: true,
  make(host, arg) {
    const g = host.game, st = g.state;
    const trade = counter(host);
    // An outpost's stall (`from` names its keeper, world/outposts.ts) sells supplies and buys salvage: it is not the
    // armoury and does not wear its name or its weapons rack.
    const post = OUTPOSTS.find((o) => o.vendor === arg?.from);
    let tab: string = post && arg?.tab !== 'sell' ? 'supplies' : arg?.tab ?? 'weapons', sig = '';
    let inspecting: WeaponId | null = null, angle = 0;
    const amounts = new Map<string, number>();
    const limit = (s: Supply) => {
      const count = st.count(s.id);
      if (st.d.level < s.level || (!count && st.packUsed >= st.packSize)) return 0;
      return Math.max(0, Math.min(Math.floor((ITEMS[s.id].stack - count) / s.n), Math.floor(st.d.scrip / s.price)));
    };
    const quantity = (s: Supply) => Math.min(limit(s), Math.max(1, amounts.get(s.id) ?? 1));
    function turn(event: Event) {
      const dial = event.target;
      if (!(dial instanceof HTMLInputElement) || dial.name !== 'armoury-angle') return;
      angle = dial.valueAsNumber;
      const stage = host.body.querySelector<HTMLElement>('.armoury-turntable');
      if (stage) stage.style.backgroundPosition = turnPosition();
      dial.setAttribute('aria-valuetext', Math.round(angle * 22.5) + ' degrees');
    }
    const turnPosition = () => (angle % 4) * 100 / 3 + '% ' + Math.floor(angle / 4) * 100 / 3 + '%';
    host.body.addEventListener('input', turn);
    if (post) host.setTitle(`${post.short} Supplies`, 'kit');
    const signature = () => [tab, st.d.scrip, st.d.level, st.d.weapons.length, st.weaponId, st.d.loadout.join(), st.up('kitcap'), st.d.skills?.crossbow, stockSignature(st), JSON.stringify(st.d.inv)].join('|');
    const sellList = () => Object.keys(st.d.inv).filter((id) => st.d.inv[id] > 0 && sellable(id))
      .sort((a, b) => ITEMS[b].value * st.count(b) - ITEMS[a].value * st.count(a));
    const render = () => {
      sig = signature();
      host.setTabs([...(post ? [] : [{ id: 'weapons', label: 'Weapons' }]), { id: 'supplies', label: 'Supplies' }, { id: 'sell', label: 'Sell' }], tab);
      let h = '';
      if (tab === 'weapons') {
        const questWeapons = QUESTS.filter(q => q.weapon && ['available', 'active', 'ready'].includes(g.quests.status(q.id)));
        for (const k of KINDS) {
          h += `<div class="pn-sec">${KIND_NAME[k]}</div>`;
          for (const id of WEAPON_ORDER) {
            const w = WEAPONS[id];
            if (w.kind !== k) continue;
            const owned = st.ownsWeapon(id), locked = st.d.level < w.level, poor = st.d.scrip < w.price;
            const cur = WEAPONS[st.weaponId].kind === k ? WEAPONS[st.weaponId].power : 0;
            const up = !owned && cur && w.power > cur ? ` <em class="up">(+${w.power - cur} on yours)</em>` : '';
            let right: string;
            if (owned) right = `<div class="own">${btn('<small>Slot</small>1', 'equip0', id, 'sq' + (st.d.loadout[0] === id ? ' on' : ''))}${btn('<small>Slot</small>2', 'equip1', id, 'sq' + (st.d.loadout[1] === id ? ' on' : ''))}</div>`;
            else if (locked) right = lockPrice(w.level, w.price);
            else right = btn(`${scripHtml(w.price)}${poor ? `<small class="why">Need ${(w.price - st.d.scrip).toLocaleString('en-US')} more</small>` : ''}`, 'buy', id, 'buy sm' + (poor ? ' off' : ''));
            const reward = !owned && questWeapons.find(q => q.weapon === id);
            const description = reward ? `${w.desc} <button class="inspect-weapon" data-a="job" data-v="${reward.id}">Earn free · ${reward.name}</button>` : w.desc;

            h += `<div class="pn-row bev wpn${locked && !owned ? ' locked' : ''}${owned ? ' owned' : ''}">${weaponTile(id, { level: w.level })}<div class="grow"><b>${w.name}</b><small>Power ${w.power}${up} · Level ${w.level}${owned ? ' · Owned' : ''}</small><p>${description}</p>
              <button type="button" class="inspect-weapon" data-inspect="${id}" aria-expanded="${inspecting === id}">${inspecting === id ? 'Close inspection' : 'Try on'}</button></div>${right}</div>
              ${inspecting === id ? `<div class="armoury-study"><div class="rook-view"></div>
                <div class="armoury-turntable" role="img" aria-label="${w.name}" style="background-image:url('ui/armoury/${id}.webp');background-position:${turnPosition()}"></div>
                <label>Rotate <input name="armoury-angle" type="range" min="0" max="15" step="1" value="${angle}" aria-valuetext="${Math.round(angle*22.5)} degrees"></label>
              </div>` : ''}`;
          }
        }
      } else if (tab === 'supplies') {
        h += fieldWork(g) + '<div class="pn-sec">Supplies</div>';
        for (const s of SUPPLIES) {
          const d = ITEMS[s.id], max = limit(s), n = quantity(s);
          const unavailable = st.d.level < s.level ? `Level ${s.level}` :
            !st.count(s.id) && st.packUsed >= st.packSize ? 'Pack full' :
            st.count(s.id) + s.n > d.stack ? 'Need ' + (st.count(s.id) + s.n - d.stack) + ' free' : 'Need ' + (s.price - st.d.scrip) + ' more';
          h += `<div class="pn-row ${!max ? 'locked' : ''}">${itemTile(s.id, s.n > 1 ? '×' + s.n : '', { size: 30 })}<div class="grow"><b>${d.name}</b><small>${st.count(s.id)} / ${d.stack} in pack · ${s.price} Scrip per ${s.n === 1 ? 'kit' : 'pack'}</small><p>${s.id === 'kit' ? kitEffect(st.up('kitcap')) : d.desc}</p></div>
            ${!max ? `<div class="lockd">${icon('lock', 16)}${unavailable}</div>` : ''}</div>`;
          if (max) h += `<div class="supply-step">${btn('−', 'supply-minus', s.id, 'sq' + (n === 1 ? ' off' : ''))}<div><b>${n * s.n} ×</b><small>Max ${max * s.n}</small></div>${btn('+', 'supply-plus', s.id, 'sq' + (n === max ? ' off' : ''))}${btn('Buy ' + scripHtml(n * s.price), 'supply', s.id, 'buy sm')}</div>`;
        }
        const crossbow = st.d.weapons.some(id => WEAPONS[id].kind === 'crossbow');
        const cycle = skillLoadout(st.d.skills, 'crossbow', st.d.level).findIndex(s => s?.id === 'cycle_ammo');
        const tip = !crossbow ? 'Special bolts need a crossbow. Voss sells the Bolt Driver at level 5.' :
          cycle < 0 ? 'Equip Cycle Ammo in Character → Loadout to use special bolts.' : 'Switch bolts with Cycle Ammo · crossbow skill ' + (cycle + 1) + '.';
        h += `<div class="pn-note">${tip} Steel bolts never run out.</div>`;
      } else {
        const list = sellList();
        h += bulkSaleRow(st);
        if (!list.length) h += `<div class="pn-empty"><div class="ei">${icon('coin', 40, 1.6)}</div><b>Nothing to sell</b><span>Salvage from scrapped robots sells here. Quest items and keys are never bought.</span></div>`;
        for (const id of list) {
          const d = ITEMS[id], n = st.count(id);
          h += `<div class="pn-row bev">${itemTile(id, n > 1 ? n : '')}<div class="grow"><b>${d.name}</b><small>${scripHtml(d.value, 12)} each · ${n} in pack</small>${stockNote(st, id)}</div>
            <div class="own">${btn(`1<small>${d.value}</small>`, 'sell1', id, 'sq')}${n > 1 ? btn(`All<small>${(d.value * n).toLocaleString('en-US')}</small>`, 'sellstack', id, 'sq on') : ''}</div></div>`;
        }
      }
      const top = host.body.scrollTop;
      host.body.innerHTML = h;
      if (inspecting && tab === 'weapons') mountRook(host.body.querySelector<HTMLElement>('.rook-view')!, g, { weapon: inspecting });
      host.body.scrollTop = top;
    };
    const inspect = (event: MouseEvent) => {
      const trigger = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-inspect]');
      if (!trigger) return;
      const id = trigger.dataset.inspect as WeaponId;
      inspecting = inspecting === id ? null : id;
      angle = 0;
      render();
      host.body.querySelector('.armoury-study')?.scrollIntoView({ block: 'nearest' });
      host.body.querySelector<HTMLButtonElement>('button[data-inspect="' + id + '"]')?.focus({ preventScroll:true });
    };
    let buying = false, active = true;
    host.body.addEventListener('click', inspect);
    return {
      render,
      dispose() { trade.dispose(); active = false; host.body.removeEventListener('input', turn); host.body.removeEventListener('click', inspect); },
      update() { if (signature() !== sig) render(); },
      act(a, v) {
        if (a === 'tab') { tab = v; host.body.scrollTop = 0; render(); return; }
        if (a === 'job') { viewJob(host, v); return; }
        if (a === 'sell1' || a === 'sellstack' || a === 'sellall') { trade.sell(a, v); return; }
        if (a === 'buy') {
          const w = WEAPONS[v as WeaponId];
          if (post || !w || st.ownsWeapon(w.id) || st.d.level < w.level || st.d.scrip < w.price) { g.sfx('ui_deny'); return; }
          st.addScrip(-w.price); st.giveWeapon(w.id);
          if (!st.d.loadout[1] && st.d.loadout[0] !== w.id) st.equip(w.id, 1);
          g.sfx('ui_buy'); g.hud.toast(w.name, 'loot', `−${w.price} scrip · ${st.d.loadout[1] === w.id ? 'Slot 2' : 'Pack → Gear'}`, '', { price: w.price });
          st.save(); render();
        } else if (a === 'equip0' || a === 'equip1') { st.equip(v as WeaponId, a === 'equip0' ? 0 : 1); g.sfx('ui_equip'); render(); }
        else if (a === 'supply-minus' || a === 'supply-plus' || a === 'supply') {
          const s = SUPPLIES.find(x => x.id === v);
          if (!s) return;
          const n = quantity(s);
          if (a !== 'supply') {
            amounts.set(v, Math.min(limit(s), Math.max(1, n + (a === 'supply-plus' ? 1 : -1))));
            g.sfx('ui_click'); render(); return;
          }
          if (!n || n !== (amounts.get(v) ?? 1)) { amounts.delete(v); g.sfx('ui_deny'); render(); return; }
          const count = s.n * n, total = s.price * n;
          // Preflight the exact stack capacity and funds again at confirmation.
          // A rapid second tap can't queue another confirmation or overcharge.
          if (buying) return;
          buying = true;
          void host.confirm(`Buy ${count} × ${ITEMS[v].name}?<small>${total} Scrip total · ${st.d.scrip - total} left</small>`, 'Buy', 'Cancel').then(ok => {
            buying = false;
            if (!ok || !active) return;
            if (limit(s) < n || st.addItem(v, count, true) !== count) { g.sfx('ui_deny'); render(); return; }
            st.addScrip(-total); amounts.delete(v); st.save(); g.sfx('ui_buy');
            g.hud.toast(`${count} × ${ITEMS[v].name}`, 'loot', `−${total} Scrip`, '', { price: total, supply: { name: ITEMS[v].name, count } }); render();
          });
        }
      },
    };
  },
};

function compareFitting(id: string, tier: number, installed: boolean, open: boolean) {
  if (id !== 'armor' && id !== 'boots' && id !== 'forge') return '';
  return `<details class="fitting" data-fitting="${id}" data-tier="${tier}"${open ? ' open' : ''}>
    <summary>${installed ? 'Inspect' : 'Try on'} tier ${tier}</summary>
    <div><figure><div class="rook-view"></div><figcaption>${installed ? 'Previous tier' : 'Equipped'}</figcaption></figure>
    <figure><div class="rook-view"></div><figcaption>${installed ? 'Equipped' : 'Tier ' + tier}</figcaption></figure></div>
  </details>`;
}

const SOURCES: Record<string, string> = {
  scrap: 'Crate Mites or Pallet Jacks',
  wire: 'Crate Mites or Arc Sentries',
  servo: 'Pallet Jacks in the Docks',
  lens: 'Rare robots or Plumb Drones',
  cell: 'Docks cog set or Welder Units',
  core: 'Gate elites',
};

function fittingStats(st: Host['game']['state'], u: UpgradeDef, tier: number) {
  switch (u.id) {
    case 'forge': {
      const attack = st.attackPower * forgeMult(tier) / forgeMult(st.up('forge'));
      return `${st.weapon.name} · ${attack.toFixed(1)} attack${tier ? ` (+${Math.round(100 * (forgeMult(tier) - 1))}%)` : ''}`;
    }
    case 'armor': return playerMaxHp(st.d.level, tier) + ' max HP';
    case 'cell': return playerMaxEnergy(tier) + ' max energy';
    case 'lens': return (10 + 4 * tier) + '% crit chance';
    case 'boots': return (100 + 4 * tier) + '% run and sprint speed';
    default: return u.desc(tier);
  }
}

function materialCost(st: Host['game']['state'], parts: [string, number][]) {
  return parts.map(([id, need]) => {
    const have = st.count(id), short = need - have;
    const hint = short > 0 ? `<small>Need ${short} more · ${SOURCES[id]}</small>` : '';
    return `<div class="cost"><span class="part ${short > 0 ? 'no' : 'ok'}">${itemTile(id, null, { size: 16 })}${ITEMS[id].name} <b>${have}/${need}</b></span></div>${hint}${stockNote(st, id)}`;
  }).join('');
}

/** Pim the Tinker: permanent upgrades bought with Scrip and salvage. */
export const tinkerPanel: PanelSpec = {
  title: 'Pim\'s Workshop', icon: 'hammer', scrip: true,
  make(host) {
    const g = host.game, st = g.state;
    const trade = counter(host);
    let receipt: { id: string; tier: number; text: string } | undefined;
    let sig = '';
    const signature = () => stockSignature(st) + '|' + st.flag('clock_repair') + '|' + st.d.scrip + '|' + st.d.level + JSON.stringify(st.d.upgrades) + JSON.stringify(st.d.inv) + st.weaponId;
    const render = () => {
      sig = signature();
      const opened = new Set(Array.from(host.body.querySelectorAll<HTMLDetailsElement>('details.fitting[open]'), el => el.dataset.fitting));
      const jumps: string[] = [];
      let h = '';
      for (const u of UPGRADES) {
        const cur = st.up(u.id), maxed = cur >= u.max, t = cur + 1;
        const fitted = receipt?.id === u.id && receipt.tier === cur;
        let body = `<p><b>${cur ? 'Equipped' : 'Base'}</b> · ${fittingStats(st, u, cur)}</p>`;
        if (fitted) body += `<p role="status" class="up">${receipt!.text}</p>`;
        let right = '<div class="maxed">Maxed</div>';
        if (!maxed) {
          const { parts = [], scrip } = u.cost(t), lvl = u.level(t), locked = st.d.level < lvl;
          const short = scrip - st.d.scrip, missing = parts.some(([id, n]) => st.count(id) < n);
          const can = !locked && short <= 0 && !missing;
          if (can && !stockWarning(st, parts)) jumps.push(`<button class="inspect-weapon" data-a="jump" data-v="${u.id}">${u.name}</button>`);
          body += `<p>Tier ${t} → <b>${fittingStats(st, u, t)}</b></p>${materialCost(st, parts)}`;
          const why = short > 0 ? 'Need ' + short.toLocaleString('en-US') + ' more' : missing ? 'Need parts' : '';
          right = locked ? lockPrice(lvl, scrip) : btn(scripHtml(scrip) + (why ? `<small class="why">${why}</small>` : ''), 'buy', u.id, 'buy sm' + (can ? '' : ' off'), `data-tier="${t}" aria-label="Fit ${u.name} ${t} for ${scrip} scrip"`);
        }
        const inspect = maxed || fitted;
        h += `<div data-upgrade="${u.id}" class="pn-row bev upg${maxed ? ' owned' : ''}"><div class="wi sm cy">${UP_ART[u.id] ? art(UP_ART[u.id]) : icon(u.icon, 24)}</div><div class="grow"><b>${u.name}</b><small>${pips(cur, u.max)} Tier ${cur}/${u.max}</small>${body}${compareFitting(u.id, inspect ? cur : t, inspect, opened.has(u.id))}</div>${right}</div>`;
      }
      const quick = jumps.length ? '<div>Can fit now · ' + jumps.join(' ') + '</div>' : '';
      const intro = `<div class="pn-note top">Permanent upgrades · Forge improves <b>all weapons</b>.${quick}</div>`;
      const top = host.body.scrollTop;
      host.body.innerHTML = intro + fieldWork(g) + h + clockRow(g);
      for (const el of host.body.querySelectorAll<HTMLDetailsElement>('details.fitting')) {
        const paint = () => {
          if (!el.open || el.querySelector('canvas')) return;
          el.querySelectorAll<HTMLElement>('.rook-view').forEach((holder, i) => {
            mountRook(holder, g, { [el.dataset.fitting!]: Number(el.dataset.tier) - 1 + i });
          });
        };
        el.addEventListener('toggle', paint); paint();
      }
      host.body.scrollTop = top;
    };
    return {
      render,
      update() { if (signature() !== sig) render(); },
      dispose: trade.dispose,
      act(a, v, el) {
        if (a === 'job') { viewJob(host, v); return; }
        if (a === 'jump') {
          host.body.querySelector<HTMLElement>(`[data-upgrade="${v}"]`)?.scrollIntoView({ block: 'center' });
          return;
        }
        if (a === 'clock-repair') { void confirmClock(host, v); return; }
        if (a !== 'buy') return;
        const u = UPGRADES.find((x) => x.id === v);
        if (!u) return;
        const t = st.up(u.id) + 1;
        if (t > u.max) return;
        const c = u.cost(t);
        const parts = c.parts ?? [];
        if (el?.dataset?.tier && Number(el.dataset.tier) !== t) return;
        const canBuy = () => st.up(u.id) + 1 === t && st.d.level >= u.level(t) && st.d.scrip >= c.scrip && parts.every(([id, n]) => st.count(id) >= n);
        if (!canBuy()) { g.sfx('ui_deny'); return; }
        trade.spend(parts, `Fit ${u.name} ${t} for ${c.scrip} scrip?`, () => {
          if (!canBuy()) { g.sfx('ui_deny'); render(); return; }
          const hp0 = st.maxHp, en0 = st.maxEnergy;
          st.commitReward(() => {
            st.addScrip(-c.scrip);
            for (const [id, n] of parts) st.removeItem(id, n);
            st.d.upgrades[u.id] = t;
            if (u.id === 'armor') st.d.hp += st.maxHp - hp0;
            if (u.id === 'cell') st.d.energy += st.maxEnergy - en0;
            st.touch(); st.events.emit('stateChanged', {});
          });
          const costs = [`−${c.scrip.toLocaleString('en-US')} scrip`, ...parts.map(([id, n]) => `−${n} ${ITEMS[id].name}`)];
          receipt = { id: u.id, tier: t, text: `Fitted tier ${t} · ${costs.join(' · ')}` };
          g.sfx('ui_buy');
          const stat = u.id === 'forge' ? `${st.attackPower.toFixed(1)} ATK` : u.id === 'armor' ? `${st.maxHp} HP`
            : u.id === 'cell' ? `${st.maxEnergy} energy` : u.id === 'lens' ? `${Math.round(st.critChance * 100)}% crit`
            : u.id === 'boots' ? `${Math.round(st.moveMult * 100)}% speed` : `Kits T${t}`;
          g.hud.toast(`${u.name} ${t} fitted`, 'good', fittingStats(st, u, t), '', {
            price: c.scrip, fitting: { id: u.id, stat, costs: costs.join(' · ') },
          });
          render();
        });
      },
    };
  },
};

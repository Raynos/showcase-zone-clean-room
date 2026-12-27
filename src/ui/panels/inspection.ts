import type { State } from '../../systems/state';
import { forgeMult, levelDamageMult } from '../../data/balance';
import { TRAITS } from '../../data/traits';
import { WEAPONS, skillLoadout } from '../../data/weapons';
import type { WeaponId } from '../../entities/humanoid/types';
import { btn, cap, weaponRarity } from './common';
import { icon } from '../icons';

/** Both counters compare base power with the weapon in hand. Forge and
 * level bonuses are shared, so show the resulting attack separately. */
export function weaponComparison(st: State, id: WeaponId) {
  const w = WEAPONS[id], held = st.weapon;
  const diff = w.power - held.power, same = held.id === id;
  const attack = w.power * levelDamageMult(st.d.level) * forgeMult(st.up('forge'));
  const delta = same ? icon('check', 17, 2.6) : diff === 0 ? 'Equal' : (diff > 0 ? '+' : '−') + Math.abs(diff);
  return `<div class="gear-values">
    <span><small>Base power</small><strong>${w.power}</strong></span>
    <span><small>Attack</small><strong>${attack.toFixed(1)}</strong></span>
    <span class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}"><small>${same ? 'In hand' : 'Power vs hand'}</small><strong>${delta}</strong></span>
  </div>${same ? '' : `<div class="gear-against">${icon(held.kind, 15)} In hand · ${held.name} · Power ${held.power}</div>`}`;
}

/** Show the fixed trait and the earned tuning, when present. */
export function weaponTraits(st: State, id: WeaponId) {
  return st.weaponTraits(id).map((t, i) => {
    const trait = TRAITS[t];
    return trait ? `<div class="gear-trait${i ? ' tuned' : ''}"><b>${icon('star', 14)} ${i ? 'Tuned · ' : ''}${trait.name}</b> ${trait.desc}</div>` : '';
  }).join('');
}

export function weaponBar(st: State, id: WeaponId, detailed = false) {
  const w = WEAPONS[id];
  const skills = w.kind === 'none' ? '' : skillLoadout(st.d.skills, w.kind, st.d.level).map((s,i) => {
    if (!s) return '';
    const cost = `${s.cd ? s.cd+'s' : 'Instant'}${s.energy ? ' · '+s.energy+' energy' : ''}`;
    return `<span>${icon(s.icon, 15)} ${detailed ? i+1+' · ' : ''}${s.name}${detailed ? '<small>'+cost+'</small>' : ''}</span>`;
  }).join('');
  return skills ? `<div class="gear-bar"><b>Skills</b>${skills}</div>` : '';
}

export function weaponStudy(st: State, id: WeaponId) {
  const w = WEAPONS[id];
  return `<div class="gear-study">
    <div class="gear-kicker">${cap(weaponRarity(w.level))} · ${cap(w.kind)} · Level ${w.level}</div>
    <strong>${w.name}</strong>
    ${weaponComparison(st, id)}${weaponTraits(st, id)}
    ${weaponBar(st,id)}
  </div>`;
}

/** The first weapon cannot move to an empty second slot. Match State.equip
 * and make that constraint visible instead of offering a dead button. */
export function slotButtons(st: State, id: WeaponId, compact = true) {
  const slots = st.d.loadout;
  return slots.map((current, i) => {
    const selected = id === current, blocked = i === 1 && id === slots[0] && !current;
    const status = blocked ? 'Choose a second weapon' : selected ? 'In slot ' + (i+1) : 'Equip slot ' + (i+1);
    const title = blocked ? status : WEAPONS[id].name + ' · ' + status;
    const label = compact ? '<small>Slot</small>' + (i+1) : blocked ? 'Needs a second weapon' : status;
    if (blocked) return `<div class="pn-btn off gear-locked${compact ? ' sq' : ''}" title="${title}" aria-disabled="true">${compact ? icon('lock',16) + '<small>Slot 2</small>' : label}</div>`;
    return btn(label, 'equip' + i, id, (compact ? 'sq' : '') + (selected ? ' on' : !compact && i === 0 ? ' pri' : ''),
      `title="${title}" aria-label="${title}" aria-pressed="${selected}"`);
  }).join('');
}

/** Turn by dragging horizontally, leaving ordinary vertical scrolling to
 * the sheet. The renderer owns the current frame, including wraparound. */
export function bindTurnSurface(el: HTMLElement, count: number, current: () => number, turn: (step: number) => void) {
  let pointer: number | null = null, origin = 0, first = 0, perStep = 0;
  const seek = (angle: number) => {
    const step = (angle % count + count) % count;
    if (step !== current()) turn(step);
  };
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    pointer = e.pointerId;
    first = current(); origin = e.clientX;
    perStep = Math.max(6, el.clientWidth / count);
    if (el.hasPointerCapture(pointer) || !el.isConnected) return;
    try { el.setPointerCapture(pointer); } catch { /* a synthetic pointer */ }
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId === pointer) seek(first + Math.round((e.clientX-origin) / perStep));
  });
  const end = (e: PointerEvent) => { if (e.pointerId === pointer) pointer = null; };
  for (const kind of ['pointerup','pointercancel','lostpointercapture'] as const) el.addEventListener(kind,end);
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault(); e.stopPropagation();
    seek(e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : current() + (e.key === 'ArrowRight' ? 1 : -1));
  });
}

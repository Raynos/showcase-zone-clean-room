import { kitEffect } from '../../data/upgrades';
import { fmtTime } from '../../core/util';
import { CONTRACTS } from '../../data/quests';
import { wearing } from '../../data/economy';
import { OVERDRIVE_LEVEL, SKILLS, SLOT3_LEVEL, ULTIMATES, WEAPONS, skillLoadout, type SkillDef, type SkillKind } from '../../data/weapons';
import type { WeaponId } from '../../entities/humanoid/types';
import { icon } from '../icons';
import { art, btn, reveal, cap, esc, itemTile, playTime, weaponTile, type PanelSpec } from './common';
import { perksAct, perksHtml, perksSig } from './perks';
import { mountRook, turnState } from './wardrobe';
import { slotButtons, weaponTraits } from './inspection';
import { skillKeys } from '../bindings';
import { stanceFor } from '../../systems/stance';

const COURSES: Record<string, string> = { range: 'Weapon Range · Target Rush', physics: 'Physics Yard · Lock-up', riding: 'Riding Course', movers: 'Movers Run', grapple: 'Grapple Course', climb: 'Climb Yard · Summit', hover_score: 'Hoverboard Park · Session' };
/** point scores (higher is better) rather than times */
const SCORES = new Set(['hover_score']);

export const charPanel: PanelSpec = {
  title: 'Character', icon: 'char', cls: 'equipment character',
  make(host, arg) {
    const g = host.game, st = g.state;
    const angle = { ...turnState(), ...arg?.preview };
    let returnTop: number | undefined = arg?.returnTop;
    let tab: string = arg?.tab ?? 'stats', sig = '';
    const signature = () => tab + st.count('kit') + '|' + st.d.level + '|' + st.d.xp + (st.d.title ?? '') + st.d.loadout.join() + st.d.active + st.d.weapons.length + JSON.stringify(st.d.skills) + JSON.stringify(st.d.upgrades) + st.d.trophies.length + Object.keys(st.d.pbs).length + (tab === 'perks' ? perksSig(g) : st.perksFree);
    const weaponCard = (slot: 0 | 1) => {
      const id = st.d.loadout[slot];
      if (!id) return `<div class="pn-slot empty" data-weapon-slot="${slot}"><div class="sl">Slot ${slot + 1}</div>
        <div class="se">Equip a second weapon to swap mid-fight.</div>
        ${btn('View weapons', 'rack', '', 'sm')}</div>`;
      const w = WEAPONS[id], kind = w.kind as SkillKind, sk = SKILLS[kind], lvl = st.d.level;
      const col = '#' + w.color.toString(16).padStart(6, '0');
      // the skill picker: every skill of this weapon kind, with a button per bar slot
      const slotted = skillLoadout(st.d.skills, kind, lvl), three = lvl >= SLOT3_LEVEL;
      const keys = skillKeys(stanceFor(kind) === 'shooter');
      const row = (s: SkillDef) => {
        const known = s.level <= lvl, at = slotted.findIndex((x) => x?.id === s.id);
        const meta = known ? `${s.cd >= 1 ? s.cd + 's cooldown' : 'instant'}${s.energy ? ` · ${s.energy} energy` : ''}` : `Learned at level ${s.level}`;
        let b = '';
        if (known) for (let i = 0; i < 3; i++) {
          if (i === 2 && !three) {
            b += `<div class="pn-btn sq no" aria-disabled="true" title="Slot 3 at level ${SLOT3_LEVEL}">${icon('lock', 14)}</div>`;
          } else {
            b += btn(`${i + 1}<kbd>${keys[i]}</kbd>`, 'skill', `${kind}:${s.id}:${i}`, 'sq' + (at === i ? ' on' : ''),
              `aria-label="${s.name} · skill slot ${i+1}" aria-pressed="${at === i}"`);
          }
        }
        return `<div class="ld${known ? (at < 0 ? ' off' : '') : ' off locked'}"><span>${icon(known ? s.icon : 'lock', 17)}</span>
          <div class="grow"><b>${s.name}</b><small>${s.desc}</small><i>${meta}</i></div>
          ${b ? `<div class="ld-b"><small>${at < 0 ? 'Assign' : 'On bar'}</small>${b}</div>` : ''}</div>`;
      };
      const u = ULTIMATES[kind], od = lvl >= OVERDRIVE_LEVEL;
      return `<div class="pn-slot${st.d.active === slot ? ' active' : ''}" data-weapon-slot="${slot}" style="--wc:${col}"><div class="sl">Slot ${slot + 1}${st.d.active === slot ? '<em>In hand</em>' : ''}</div>
        <div class="sw">${weaponTile(id, { level: w.level })}<div class="grow"><b>${w.name}</b><small>${cap(w.kind)} · Power ${w.power}</small></div>
          ${btn(icon('eye',19),'rack',id,'sq',`aria-label="Inspect ${w.name}" title="Inspect ${w.name}"`)}</div>
        ${weaponTraits(st,id)}
        <div class="sk"><div class="ld-h">Skills<em>${three ? 'Three on the bar' : `Two on the bar · third slot at level ${SLOT3_LEVEL}`}</em></div>${sk.map(row).join('')}
        <div class="ld ult${od ? '' : ' off'}"><span>${icon(od ? 'overdrive' : 'lock', 16)}</span><div class="grow"><b>${u.name}</b><small>${u.desc}</small><i>${od ? 'Overdrive · spends the full meter' : `Overdrive opens at level ${OVERDRIVE_LEVEL}`}</i></div></div></div></div>`;
    };
    const render = () => {
      sig = signature();
      host.setTabs([{ id: 'stats', label: 'Overview' }, { id: 'gear', label: 'Loadout' }, { id: 'perks', label: st.perksFree ? `Perks <em>${st.perksFree}</em>` : 'Perks' }, { id: 'records', label: 'Records' }], tab);
      const d = st.d;
      let h = '';
      if (tab === 'stats') {
        const next = st.xpNext, kills = Object.keys(d.kills).filter((k) => !k.startsWith('any')).reduce((s, k) => s + d.kills[k], 0);
        const slot = (i: 0 | 1) => {
          const id = d.loadout[i];
          if (!id) return `<div data-a="rack" title="View weapons"><div class="pn-it empty">${icon('sword',18)}</div><small>Slot ${i + 1}</small></div>`;
          return `<div class="${d.active === i ? 'hand' : ''}" data-a="load-slot" data-v="${i}" title="${WEAPONS[id].name} · Loadout">${weaponTile(id, { level: WEAPONS[id].level, cls: d.active === i ? 'sel' : '' })}<small>${d.active === i ? 'In hand' : `Slot ${i + 1}`}</small></div>`;
        };
        h += `<div class="ch-overview"><div class="ch-hero bev"><div class="ch-port"><div class="rook-view"></div></div>
          <div class="ch-info"><div class="gear-kicker">Level ${d.level}</div>
          <div class="ph-name">${esc(d.name)}</div><div class="ph-title">${d.title ? esc(d.title) : 'No title yet'}</div>
          <div class="pn-bar cyb"><i style="transform:scaleX(${isFinite(next) ? Math.min(1, d.xp / next) : 1})"></i></div><div class="ph-xp">${isFinite(next) ? `${d.xp.toLocaleString('en-US')} / ${next.toLocaleString('en-US')} XP to level ${d.level + 1}` : 'Maximum level'}</div>
          <div class="ch-gear">${slot(0)}${slot(1)}<div data-a="kits" title="View repair kits">${itemTile('kit', String(st.count('kit')))}<small>${st.count('kit') ? 'Kits' : 'No kits'}</small></div></div>
          ${btn(icon('trophy',15) + (wearing(st)?.name ?? 'Keepsakes'), 'headpiece', '', 'sm ghost')}</div></div><div class="ch-readout">`;
        const S = (ic: string, label: string, val: string, why: string, dc = '') => `<div class="pn-stat bev"><div class="pn-disc ${dc}">${icon(ic, 18)}</div><div class="grow"><small>${label}</small><i>${why}</i></div><b>${val}</b></div>`;
        const fromUp = (id: string, name: string, none: string) => st.up(id) ? `${name} tier ${st.up(id)} from Pim` : none;
        h += '<div class="pn-sec">Attributes</div><div class="pn-stats">';
        h += S('shield', 'Max health', String(st.maxHp), `Grows with level · ${fromUp('armor', 'Plate lining', 'Pim\'s plate lining adds more')}`, 'green');
        h += S('bolt', 'Energy', String(st.maxEnergy), `Skills spend it · ${fromUp('cell', 'Energy cell', 'Pim\'s energy cell adds more')}`, 'cy');
        h += S(st.weapon.kind, 'Attack power', st.attackPower.toFixed(1), `${st.weapon.name} power ${st.weapon.power}, raised by your level${st.up('forge') ? ` and forge tier ${st.up('forge')}` : ''}`);
        h += S('target', 'Crit chance', Math.round(st.critChance * 100) + '%', `A crit hits much harder · ${fromUp('lens', 'Crit lens', 'Pim\'s crit lens adds more')}`, 'gold');
        h += S('kit', 'Repair kit', '×' + st.count('kit'), kitEffect(st.up('kitcap')), 'green');
        h += S('dash', 'On-foot speed', Math.round(st.moveMult * 100) + '%', fromUp('boots', 'Servo boots', 'Pim\'s servo boots make you faster'), 'cy');
        h += S('hammer', 'Forge tier', `${st.up('forge')}/6`, `Every weapon you own hits ${st.up('forge') * 15}% harder`);
        h += S('skull', 'Robots scrapped', kills.toLocaleString('en-US'), 'Fighting is where most XP comes from', 'dim');
        h += S('sun', 'Time played', playTime(d.playTime), 'On this device', 'dim');
        h += '</div>';
        h += '<div class="pn-sec">Title</div><div class="pn-chips">';
        h += `<div class="pn-chip${!d.title ? ' on' : ''}" data-a="title" data-v="">None</div>`;
        for (const t of d.titles) h += `<div class="pn-chip${d.title === t ? ' on' : ''}" data-a="title" data-v="${t}">${t}</div>`;
        h += '</div>';
        if (!d.titles.length) h += '<div class="pn-note">Titles are earned from the kill-contract board in Brasswick.</div>';
        h += '</div></div>';
      } else if (tab === 'gear') {
        h += `<div class="load-links">${btn('View weapons', 'rack', '', 'sm ghost')}${btn('Armoury', 'armoury', '', 'sm ghost')}</div>`;
        h += '<div class="load-grid">' + weaponCard(0) + weaponCard(1) + '</div>';
        h += '<div class="pn-sec" data-rack>Armoury</div>';
        for (const id of d.weapons) {
          const w = WEAPONS[id];
          h += `<div class="pn-row ch-weapon">${weaponTile(id, { level: w.level, act: 'rack' })}<div class="grow"><b>${w.name}</b><small>${cap(w.kind)} · Power ${w.power}</small></div>
            <div class="own">${slotButtons(st,id)}</div></div>`;
        }
        h += '<div class="pn-note">Armourer Voss sells new weapons as you level. Pim\'s forge tiers improve all of them at once.</div>';
      } else if (tab === 'perks') {
        h += perksHtml(g);
      } else {
        const hits = g.combat.lastDefeat;
        if (hits?.length) {
          const last = hits[hits.length - 1];
          h += '<div class="pn-sec">Last defeat · Recent hits</div><div class="pn-pbs">';
          for (const hit of hits) {
            const when = hit === last ? 'Final hit' : `${(last.t-hit.t).toFixed(1)}s earlier`;
            h += `<div class="has"><span>${when} · ${esc(hit.by)}</span><b>−${hit.amount} HP</b></div>`;
          }
          h += `</div><div class="pn-note">${esc(last.avoid)}</div>`;
        }
        h += '<div class="pn-sec">Personal bests</div><div class="pn-pbs">';
        const keys = [...Object.keys(COURSES), ...Object.keys(d.pbs).filter((k) => !COURSES[k])];
        for (const k of keys) {
          const v = d.pbs[k];
          h += `<div class="${v !== undefined ? 'has' : ''}"><span>${COURSES[k] ?? k}</span><b>${v !== undefined ? (SCORES.has(k) ? Math.round(v).toLocaleString() + ' pts' : fmtTime(v)) : '—'}</b></div>`;
        }
        h += '</div><div class="pn-sec">Trophies</div>';
        const earned = CONTRACTS.filter((c) => d.trophies.includes(c.id));
        if (!earned.length) h += '<div class="pn-note">No trophies yet. Claim a contract at the board by the plaza to hang your first.</div>';
        else { h += '<div class="pn-tro">'; for (const c of earned) h += `<div><span>${art('trophy')}</span><b>${c.trophy}</b><small>"${c.title}"</small></div>`; h += '</div>'; }
        h += `<div class="pn-sec">Discoveries</div><div class="pn-pbs"><div class="has"><span>Secrets, caches and vistas found</span><b>${Object.keys(d.found).length}</b></div></div>`;
      }
      const top = returnTop ?? host.body.scrollTop;
      returnTop = undefined;
      host.body.innerHTML = h;
      if (tab === 'stats') mountRook(host.body.querySelector<HTMLElement>('.rook-view')!, g, {}, angle);
      host.body.scrollTop = top;
    };
    return {
      render,
      resumeArgs: () => ({ ...arg, tab, returnTop: host.body.scrollTop, preview: { ...angle } }),
      update() { if (signature() !== sig) render(); },
      act(a, v) {
        if (a === 'tab') { tab = v; host.body.scrollTop = 0; render(); }
        else if (perksAct(g, a, v)) render();
        else if (a === 'kits') {
          if (st.count('kit')) host.open('bag', {item: 'kit'}, true);
          else void host.notice('No repair kits', 'Restock at Voss’s Armoury or an outpost supply stall.');
        }
        else if (a === 'rack') host.open('bag', {tab: 'gear', item: v}, true);
        else if (a === 'headpiece') host.open('bag', {tab: 'wear'}, true);
        else if (a === 'armoury') reveal(host.body, host.body.querySelector('[data-rack]'), true);
        else if (a === 'load-slot') {
          tab = 'gear'; host.body.scrollTop = 0; render();
          reveal(host.body, host.body.querySelector(`[data-weapon-slot="${v}"]`), true);
        }
        else if (a === 'title') { st.d.title = v || null; st.touch(); g.sfx('ui_click'); render(); }
        else if (a === 'skill') {
          // put a skill in a bar slot; if it already sat in another, the two trade places
          const [kind, id, n] = v.split(':'), i = +n;
          const cur = skillLoadout(st.d.skills, kind as SkillKind, st.d.level).map((s) => s?.id ?? null);
          const from = cur.indexOf(id);
          if (from === i) return;
          if (from >= 0) cur[from] = cur[i];
          cur[i] = id;
          st.d.skills = { ...st.d.skills, [kind]: cur }; st.touch();
          g.sfx('ui_equip'); render();
        }
        else if (a === 'equip0' || a === 'equip1') { st.equip(v as WeaponId, a === 'equip0' ? 0 : 1); g.sfx('ui_equip'); render(); }
      },
    };
  },
};

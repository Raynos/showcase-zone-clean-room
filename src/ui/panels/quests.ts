import { districtJobs, levelPay, speakerPin, unlockGap } from '../../systems/shift-handoff';
import { neededXp, rangePlan } from '../../systems/quests';
import { BELL_TARGET } from '../../data/range';
import { MAX_LEVEL } from '../../data/balance';
import { ITEMS } from '../../data/items';
import { OUTPOSTS } from '../../data/outposts';
import { pin } from '../../systems/navigation';
import { MAIN_QUESTS, QUESTS, QUEST_BY_ID, type QuestDef } from '../../data/quests';
import { WEAPONS } from '../../data/weapons';
import type { WeaponId } from '../../entities/humanoid/types';
import type { Game } from '../../game';
import { icon } from '../icons';
import { TITAN_BOX, unclaimedBox } from '../../systems/drops/cargo';
import { art, btn, itemTile, reveal, scripHtml, weaponTile, type Host, type PanelSpec } from './common';

/** Let an explorer use the spare optics on the mail run. Once the parcel
 * has been taken, Ines should never send the player back to an empty box. */
export function jobHint(g: Game, q: QuestDef) {
  if (q.id === 'q_range') {
    const plan = rangePlan(g);
    if (plan?.bell) return 'North gate, then left. Drop three dummies. The roll drill there covers the last ' + plan.short + ' XP.';
  }
  if (q.id !== 'q_lenses' || g.state.found('dispatch_3')) return q.mid;
  return !g.state.count('lens') && g.state.packUsed >= g.state.packSize
    ? 'Free one pack slot. Follow the winged signs east of Benchmark. Two lenses under the brass scope.'
    : 'Drones carry lenses. Follow the winged signs east of Benchmark. I left two spares under the brass scope.';
}

export { unlockGap };

/** Reward strip shared by the quest log and conversations. */
export function rewardsHtml(q: QuestDef, g: Game): string {
  const xp = g.state.rewardXp(q.xp);
  let h = `<div class="pn-rew"><span class="rxp">${icon('star', 14)}${g.state.d.level === MAX_LEVEL ? 'Max level' : xp.toLocaleString('en-US') + ' XP'}</span>${scripHtml(q.scrip)}`;
  for (const [id, n] of q.items ?? []) h += `<span class="ri">${itemTile(id, null, { size: 18 })}${n > 1 ? n + '× ' : ''}${ITEMS[id]?.name ?? id}</span>`;
  if (q.weapon) { const w = WEAPONS[q.weapon as WeaponId]; h += `<span class="rw"><span class="pn-it">${art(w.id)}</span>${w.name}${g.state.ownsWeapon(w.id) ? ' · Already owned' : ''}</span>`; }
  if (q.id === 'q_titan' && unclaimedBox(g.state))
    h += '<span class="ri">+ Strongbox · ' + TITAN_BOX.scrip.toLocaleString('en-US') + ' scrip &amp; parts</span>';
  return h + '</div>';
}
export function objectivesHtml(g: Game, q: QuestDef): string {
  const p = g.quests.progress(q);
  return '<div class="pn-objs">' + q.objectives.map((o, i) => `<div class="${p[i] >= o.n ? 'done' : ''}"><i>${p[i] >= o.n ? icon('check', 13, 3) : ''}</i><span>${o.text}</span>${o.n > 1 ? `<b>${p[i]} / ${o.n}</b><div class="pn-bar${p[i] >= o.n ? ' green' : ''}"><i style="transform:scaleX(${Math.min(1, p[i] / o.n)})"></i></div>` : ''}</div>`).join('') + '</div>';
}
const TIER = ['', 'Levels 1-6', 'Levels 6-12', 'Levels 11-20'];

// Open a specific offer without accepting it or replacing the tracked route.
export function viewJob(host: Host, id: string) {
  const status = host.game.quests.status(id);
  if (status === 'locked' || status === 'done') return;
  host.open('quests', { tab: status === 'available' || status === 'low' ? 'avail' : 'active', focus: id }, true);
}

export function fieldWork(g: Game) {
  const id = g.state.d.level >= 19 ? 'b6_blackout' : 'b5_echo';
  if (g.quests.status(id) !== 'available') return '';
  const job = QUEST_BY_ID[id], post = OUTPOSTS.find(o => o.giver === job.giver)!;
  return btn(`${job.name}<small class="why">${post.name} · ${job.scrip.toLocaleString('en-US')} scrip</small>`, 'job', id, 'sm ghost', 'style="margin-bottom:8px"');
}

// When a character can finish training before heading home, keep the
// choice available after the one-time message at the dummies has gone.
function rangeOffer(g: Game) {
  if (g.interior) return;
  const plan = rangePlan(g);
  if (plan?.bell && plan.status !== 'available') return plan;
}

export const questsPanel: PanelSpec = {
  title: 'Quest Log', icon: 'quests', cls: 'quest-log',
  make(host, arg) {
    const g = host.game, qs = g.quests;
    const place = (id: string) => {
      const post = OUTPOSTS.find(o => o.giver === id);
      return post ? ' at ' + post.name : ['quest1', 'quest2', 'quest3'].includes(id) ? ' in Brasswick' : '';
    };
    let tab: string = arg?.tab ?? 'active', sig = '', open: string | null = arg?.focus ?? null;
    let focus = open;
    const signature = () => tab + g.state.d.level + '|' + g.state.d.xp + '|' + g.state.d.weapons.length + (open ?? '') + (qs.tracked ?? '') + QUESTS.map((q) => qs.status(q.id)[0] + qs.progress(q).join('')).join('|');
    const card = (q: QuestDef, st: string) => {
      const ready = st === 'ready', isOpen = open === q.id || st === 'active' || ready, tracked = (st === 'active' || ready) && qs.active()[0]?.id === q.id;
      let h = `<div class="pn-q pn-card bev stripe ${st}${tracked ? ' tracked' : ''}${isOpen ? ' open' : ''}" data-a="q" data-v="${q.id}"><div class="qh"><i class="qm">${ready ? '?' : st === 'done' ? icon('check', 14, 3) : st === 'low' ? icon('lock', 13) : '!'}</i><div class="grow"><b>${q.name}</b><small>${MAIN_QUESTS.includes(q.id) ? `Last Shift · ${MAIN_QUESTS.indexOf(q.id) + 1} / ${MAIN_QUESTS.length} · ` : ''}Level ${q.level} · ${g.npcName(q.giver)}</small></div>${ready ? '<span class="pn-tag gold">Ready</span>' : tracked ? `<span class="pn-tag warm">${icon('target', 12)}Tracked</span>` : ''}</div>`;
      if (st === 'active' || ready) {
        h += objectivesHtml(g, q);
        h += `<div class="qt">${ready ? `Report to <b>${g.npcName(q.turnIn ?? q.giver)}</b>${place(q.turnIn ?? q.giver)}.` : jobHint(g, q)}</div>` + rewardsHtml(q, g);
        const canDrop = qs.canAbandon(q.id);
        h += `<div class="pn-acts">${btn(tracked ? `${icon('check', 15, 2.6)}Tracking` : `${icon('target', 15)}Track`, 'track', q.id, tracked ? 'on' : 'pri')}${btn(`${icon('map', 15)}Map`, 'map', q.id, 'fit')}${btn('Abandon', 'drop', q.id, 'ghost fit' + (canDrop ? '' : ' off'))}</div>`;
        if (!canDrop && !ready) h += '<div class="pn-note">This job handed you something to use, so it cannot be dropped.</div>';
      } else if (st === 'available') {
        h += `<div class="qt">Speak to <b>${g.npcName(q.giver)}</b>${place(q.giver)}.</div>`;
        if (isOpen) {
          h += rewardsHtml(q, g);
          if (speakerPin(g, q.giver)) h += '<div class="pn-acts">' + btn(icon('map', 15) + 'Mark giver', 'mark-giver', q.id, 'pri') + '</div>';
        }
      }
      else if (st === 'low') h += `<div class="qt">${unlockGap(g, q)} XP to level ${q.level}.</div>`;
      else if (st === 'done' && isOpen) h += `<div class="qt">${q.outro[q.outro.length - 1]}</div>`;
      return h + '</div>';
    };
    const render = () => {
      sig = signature();
      const by = (s: string[]) => QUESTS.filter((q) => s.includes(qs.status(q.id))).sort((a, b) => Number(MAIN_QUESTS.includes(b.id)) - Number(MAIN_QUESTS.includes(a.id)));
      const act = by(['ready', 'active']).sort((a, b) => (qs.status(a.id) === 'ready' ? 0 : 1) - (qs.status(b.id) === 'ready' ? 0 : 1));
      const avail = by(['available']), low = by(['low']), done = by(['done']);
      host.setTabs([{ id: 'active', label: `Active${act.length ? ` <em>${act.length}</em>` : ''}`, pip: act.some((q) => qs.status(q.id) === 'ready') }, { id: 'avail', label: `Open${avail.length ? ` <em>${avail.length}</em>` : ''}` }, { id: 'done', label: `Done <em>${done.length}/${QUESTS.length}</em>` }], tab);
      let h = '';
      if (tab === 'active') {
        if (act.length > 1) {
          const current = qs.active()[0]?.id;
          h += `<div class="quest-track"><span>Track</span>${act.map(q =>
            btn(icon(q.id === current ? 'check' : 'target', 15) + q.name, 'focus-track', q.id,
              'sm' + (q.id === current ? ' on' : ''), `aria-label="Track ${q.name}" aria-pressed="${q.id === current}"`)).join('')}</div>`;
        }
        const chapter = MAIN_QUESTS.find(id => qs.status(id) !== 'done');
        const waiting = chapter && qs.status(chapter) === 'low';
        const next = chapter && (waiting || !act.length && qs.status(chapter) === 'available') ? QUEST_BY_ID[chapter] : undefined;
        if (next) {
          const pay = waiting ? levelPay(g) : null, speaker = speakerPin(g, next.giver);
          const lesson = !pay && waiting && next.id === 'q_gatecrasher' ? rangeOffer(g) : undefined;
          const lead = lesson?.status === 'active' ? ''
            : lesson ? btn(icon('map', 15) + 'Mark drill', 'mark-drill', '', 'sm pri')
            : pay ? btn(icon('map', 15) + 'Mark ' + pay.to.label, 'mark-pay', pay.key, 'sm pri')
            : speaker ? btn(icon('map', 15) + 'Mark giver', 'mark-giver', next.id, 'sm pri') : '';
          const where = lesson ? (lesson.bow ? 'Bow +' + lesson.bow + ' · ' : '') + 'Roll drill +' + lesson.bell + ' XP'
            : pay ? pay.name + ' · +' + pay.xp.toLocaleString('en-US') + ' XP'
            : (waiting ? 'Ask ' : 'Speak to ') + g.npcName(next.giver) + place(next.giver);
          const gap = waiting ? neededXp(g, next) : 0;
          const progress = pay && pay.xp >= gap ? 'Level ' + next.level + ' on collection' :
            waiting ? unlockGap(g, next) + ' XP to level ' + next.level : '';
          const n = MAIN_QUESTS.indexOf(next.id) + 1;
          h += `<div class="pn-row shift-next"><div class="grow"><em>Last Shift · ${n} / ${MAIN_QUESTS.length}</em><b>${next.name}</b>
            <small>${progress ? progress + ' · ' : ''}${where}</small></div>${lead}</div>`;
          if (waiting && !act.length) {
            const options = districtJobs(g, next.id)?.jobs.filter(q => qs.status(q.id) === 'available').slice(0,3);
            if (options?.length) h += '<div class="pn-sec">Suggested jobs</div>' + options.map(q => {
              const tile = q.weapon ? weaponTile(q.weapon, { level: q.level }) : q.items?.length ? itemTile(q.items[0][0],null) : icon('quests',30);
              const xp = g.state.rewardXp(q.xp).toLocaleString('en-US');
              return `<div class="pn-row shift-offer">${tile}<div class="grow"><b>${q.name}</b><small>${g.npcName(q.giver)}${place(q.giver)}</small>
                <p>+${xp} XP · ${q.objectives[0].text}</p></div>${btn('View','job',q.id,'sm ghost',`aria-label="View ${q.name}"`)}</div>`;
            }).join('');
          }
        }
        h += fieldWork(g);
        if (!act.length && !next) h += `<div class="pn-empty">${icon('quests', 36, 1.6)}<b>No active quests</b><span>${avail.length ? 'There’s work in the yard. Look for the yellow <em>!</em>' : low.length ? 'Level up to unlock more work.' : 'Every job has been handed in.'}</span></div>`;
        else h += act.map((q) => card(q, qs.status(q.id))).join('');
      } else if (tab === 'avail') {
        if (!avail.length && !low.length) h = `<div class="pn-empty">${icon('check', 36, 1.6)}<b>Nothing waiting</b><span>You have taken every job on offer.</span></div>`;
        for (let t = 1; t <= 3; t++) {
          const a = avail.filter((q) => q.tier === t), l = low.filter((q) => q.tier === t);
          if (!a.length && !l.length) continue;
          h += `<div class="pn-sec">${TIER[t]}</div>` + a.map((q) => card(q, 'available')).join('') + l.map((q) => card(q, 'low')).join('');
        }
      } else {
        if (!done.length) h = `<div class="pn-empty">${icon('trophy', 36, 1.6)}<b>Nothing finished yet</b><span>Completed quests are kept here.</span></div>`;
        else h = done.map((q) => card(q, 'done')).join('');
      }
      const top = host.body.scrollTop;
      host.body.innerHTML = h;
      host.body.scrollTop = top;
      if (focus) {
        reveal(host.body,host.body.querySelector(`[data-a="q"][data-v="${focus}"]`), true);
        focus = null;
      }
    };
    return {
      render,
      update() { if (signature() !== sig) render(); },
      act(a, v) {
        if (a === 'mark-drill') {
          const plan = rangeOffer(g);
          if (!plan || plan.status === 'active' || levelPay(g)) { render(); return; }
          pin(g, BELL_TARGET);
          host.close(true);
        }
        else if (a === 'mark-pay') {
          const pay = levelPay(g);
          if (!pay || pay.key !== v) { render(); return; }
          pin(g, pay.to);
          host.close(true);
        }
        else if (a === 'mark-giver') {
          const q = QUEST_BY_ID[v], target = q && speakerPin(g, q.giver);
          if (!target || !['available','low'].includes(qs.status(v))) { render(); return; }
          pin(g, target);
          host.close(true);
        }
        else if (a === 'job') { tab = 'avail'; focus = open = v; render(); }
        else if (a === 'tab') { tab = v; open = null; host.body.scrollTop = 0; render(); }
        else if (a === 'q' && tab === 'active') {
          reveal(host.body,host.body.querySelector(`[data-a="q"][data-v="${v}"]`), true);
        }
        else if (a === 'q') { open = open === v ? null : v; g.sfx('ui_click'); render(); }
        else if (a === 'track' || a === 'focus-track') {
          if (a === 'focus-track') focus = v;
          pin(g, null); qs.track(v); g.sfx('ui_click'); render();
        }
        else if (a === 'map') { pin(g, null); qs.track(v); host.open('map', null, true); }
        else if (a === 'drop') {
          const q = QUEST_BY_ID[v];
          host.confirm(`Abandon ${q.name}?<small>Progress is cleared. ${g.npcName(q.giver)} will offer it again.</small>`, 'Abandon', 'Keep it', true).then((ok) => { if (ok && qs.abandon(v)) render(); });
        }
      },
    };
  },
};

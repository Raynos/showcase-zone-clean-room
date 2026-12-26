import { State } from '../../systems/state';
import { inputCode } from '../../core/input';
import { setView } from '../../systems/view';
import { bandAt, inTown, PADS, ROCK } from '../../world/layout';
import { el } from '../hud';
import { foundryType } from '../loading';
import { icon } from '../icons';
import type { Host } from './common';
import { esc, playTime } from './common';
import './title.css';

/** Where the save left Rook, in words. */
function where(host: Host): string {
  // The saved coordinate may have been relocated by this world's safety check.
  const { x, z } = host.game.player.pos;
  if (inTown(x, z)) return 'Back to Brasswick';
  const b = bandAt(x, z);
  if (b) return `Back to ${b.name}`;
  if (Math.hypot(x - ROCK.x, z - ROCK.z) < ROCK.r * .85) return 'Back to The Rock';
  const course = Object.values(PADS).find(p => x > p.x0 - 3 && x < p.x1 + 3 && z > p.z0 - 3 && z < p.z1 + 3);
  return course ? `Back to ${course.name}` : 'Back to the Proving Yard';
}
/** What Continue will load: level, title, quest in hand, time played. */
function saveCard(host: Host): string {
  const g = host.game, d = g.state.d, next = g.state.xpNext;
  const q = g.quests.active()[0];
  const xp = isFinite(next) ? Math.min(1, d.xp / next) : 1;
  return `<div class="tt-save">
    <div class="lv"><span>Lv</span>${d.level}</div>
    <div class="grow">
      <div class="tt-account"><b>${esc(d.name)}${d.title ? ` <em>${esc(d.title)}</em>` : ''}</b><time>${playTime(d.playTime)}</time></div>
      <small>${q ? esc(q.name) : 'No quest in hand'}</small>
      <div class="pn-bar cyb"><i style="transform:scaleX(${xp})"></i></div>
    </div></div>`;
}

/** The yard's winged freight stamp. */
const titleMark = `
  <svg class="tt-stamp" aria-hidden="true" viewBox="-110 -42 220 84">
    <defs>
      <path id="tt-wing" d="M31-13H108L96-3H34ZM35 2H89L78 10H35ZM34 15H70L58 22H31Z"/>
    </defs>
    <g fill="currentColor"><use href="#tt-wing"/><use href="#tt-wing" transform="scale(-1 1)"/></g>
    <g fill="none" stroke="currentColor">
      <circle r="32" stroke-width="2"/>
      <path d="M-29-20A35 35 0 0 1 29-20" stroke-width="4" stroke-dasharray="1.5 5"/>
      <path d="M-28 23Q0 50 28 23" stroke-width="2"/>
      <path d="M0-24L22-12V12L0 24L-22 12V-12ZM-22-12L0 1L22-12M0 1V24M-11-18L11-5V18" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <path fill="currentColor" d="M-18-6L-4 14V18L-18-1ZM-18 8L-4 3V7L-18 12Z"/>
  </svg>
  ${foundryType('tt')}
  <div class="tt-sub">Last Shift</div>`;

/** Title card over the live scene. Resolves once the player chooses to play. */
export function showTitle(host: Host, root: HTMLElement): Promise<void> {
  const g = host.game, st = g.state, tap = g.input.isTouch ? 'tap' : 'click';
  return new Promise((resolve) => {
    const has = State.hasSave() && st.d.playTime > 5;
    const hint = State.newer ? 'Newer save protected. Progress won’t save.'
      : has ? where(host) : 'Report to Odell. Find the missing freight.';
    const t = el('div', 'pn-title tt-start');
    t.innerHTML = `<div class="tt-logo">${titleMark}</div>
      <div class="tt-menu">
        ${has ? saveCard(host) : ''}
        <div class="tt-btn pri" data-t="go">
          <b>${has ? 'Continue' : 'Enter Brasswick'}</b>
          <small>${hint}</small>
        </div>
        <div class="tt-row">
          ${has ? '<div class="tt-btn ghost" data-t="new"><b>New game</b></div>' : ''}
          <div class="tt-btn ghost" data-t="set">${icon('gear', 19)}<b>Settings</b></div>
          <div class="tt-btn ghost" data-t="view" title="View · ${tap} to switch">${icon('eye', 19)}<b></b></div>
        </div>
      </div>
      <div class="tt-ver">Highland Foundry · V4${State.newer ? '' : ' · Saves on this device'}</div>`;
    root.appendChild(t);
    const view = t.querySelector('[data-t="view"] b')!;
    const syncView = () => { view.textContent = st.d.settings.view === 'first' ? 'First person' : 'Third person'; };
    syncView();
    // Settings can also change the view. Refresh when its sheet closes.
    const sheet = new MutationObserver(syncView);
    sheet.observe(root, { attributes: true, attributeFilter: ['class'] });
    requestAnimationFrame(() => t.classList.add('on'));
    let done = false;
    const start = () => {
      if (done) return;
      done = true;
      sheet.disconnect();
      window.removeEventListener('keydown', key);
      g.audio?.unlock?.();
      g.sfx('ui_open');   // the interface's own rising cue: no job was taken
      t.classList.add('out');
      setTimeout(() => { t.remove(); resolve(); }, 200);
    };
    let down: { id: number; button: HTMLElement | null } | null = null;
    const button = (e: PointerEvent) => (e.target as Element).closest<HTMLElement>('[data-t]');
    const release = () => { down?.button?.classList.remove('press'); down = null; };
    t.addEventListener('pointerdown', (e) => {
      release();
      down = { id: e.pointerId, button: button(e) };
      down.button?.classList.add('press');
    });
    t.addEventListener('pointercancel', release);
    t.addEventListener('pointerup', (e) => {
      // A drop begun during loading must not double as a tap to start.
      if (!down || e.pointerId !== down.id) return;
      const b = down.button;
      release();
      if (done || b !== button(e)) return;
      if (!b) { if (!has) start(); return; }
      const a = b.dataset.t;
      if (a === 'go') start();
      else if (a === 'set') { g.sfx('ui_click'); host.open('menu'); }
      else if (a === 'view') {
        g.sfx('ui_click');
        setView(g, st.d.settings.view === 'first' ? 'third' : 'first');
        syncView();
      }
      else if (a === 'new') {
        g.sfx('ui_click');
        host.confirm(`Start a new game?<small class="tt-reset">Your level ${st.d.level} character and all progress on this device will be erased.</small>`, 'Erase and restart', 'Cancel', true)
          .then((ok) => { if (ok) { st.reset(); location.reload(); } });
      }
    });
    const key = (e: KeyboardEvent) => {
      const code = inputCode(e);
      if ((code === 'Enter' || code === 'Space') && !document.querySelector('.pn-modal.on') && !g.panels?.current) start();
    };
    window.addEventListener('keydown', key);
  });
}

import { Vector3 } from 'three';
import { inputCode } from '../../core/input';
import { COURSE_PARS, medalOf } from '../../data/overtime';
import type { Game } from '../../game';
import type { Tally } from '../../systems/tally';
import { icon } from '../icons';
import { calm, esc, playTime, type PanelSpec } from './common';
import './ending.css';

/** The run's numbers, read from the save: [icon, disc tone, figure, label]. */
type Stat = [string, string, string, string];

const fmt = (n: number) => n.toLocaleString('en-US');

/** A still view down the lantern street, with both the clock face and the
 * orrery in frame. Rook and the saved return position stay where they are. */
function holdSquare(g: Game) {
  const { cameraRig: rig, env } = g;
  const paused = g.paused, { clockRunning, forcedHour, forcedWeather } = env;
  const eye = new Vector3(), aim = new Vector3();
  const frame = {
    pos: () => g.camera.aspect < 1 ? eye.set(-4.1,3.3,6.5) : eye.set(-6.4,3.45,8.1),
    look: () => g.camera.aspect < 1 ? aim.set(-26,2.75,1.4) : aim.set(-26,1.75,.5),
    fov: 64, letterbox: false,
  };
  g.paused = true;
  env.clockRunning = false;
  env.forcedHour = null;
  env.forcedWeather = env.weather;
  rig.startCine(frame, true);
  return () => {
    if (rig.cine === frame) rig.endCine();
    env.clockRunning = clockRunning;
    env.forcedHour = forcedHour;
    env.forcedWeather = forcedWeather;
    g.paused = paused;
  };
}

/**
 * The zone-complete card (systems/ending.ts): the zone's name, one line from Brasswick, and the run's
 * numbers as eight tiles, every figure from the save. Finish here or keep playing. Drawn from the panel
 * kit (a bevelled card on the sheet's own linen, stat discs, two equal choices) over the scene: on a phone
 * upright a single column, on its side the title beside the numbers, on a desktop four tiles a row.
 */
export const endingPanel: PanelSpec = {
  title: 'Zone complete', icon: 'trophy', cls: 'dialog zc-sheet',
  make(host, arg) {
    const g = host.game, st = g.state, d = st.d, first = !!arg?.first;
    const T = (g as unknown as { tally?: Tally }).tally;
    let musicT = 0, visibleFrame = false, stamped = false;
    let presented: (() => void) | undefined = arg?.presented;
    let release: (() => void) | undefined;
    let awaitingExit = false, saveFailed = false;

    // The hand-in has already balanced the ledger. Inking this copy is
    // optional and belongs to this viewing, including on Tally Book replay.
    const entry = () => {
      const line = '<span>Tally’s book</span><b>412</b>';
      return stamped
        ? `<div class="zc-slip inked">${line}<strong>Received</strong></div>`
        : `<button type="button" class="zc-slip" data-a="stamp412" aria-label="Stamp Tally’s entry for crate 412" aria-keyshortcuts="E">${line}<strong>Stamp entry<kbd>E</kbd></strong></button>`;
    };
    const stamp = () => {
      if (stamped) return;
      const slip = host.body.querySelector<HTMLElement>('.zc-entry');
      if (!slip) return;
      stamped = true;
      slip.innerHTML = entry();
      g.sfx('tally_stamp', { vol: .85, pitch: .86 });
      g.haptic?.(24);
    };

    const stats = (): Stat[] => {
      let robots = 0;
      for (const [k, n] of Object.entries(d.kills)) if (!k.startsWith('any:') && k !== 'dummy') robots += n;
      const wanted = T ? T.cat('wanted') : [], bossN = T ? T.count(wanted) : 0;
      const medals = COURSE_PARS.filter((c) => medalOf(c, T ? T.best(c.id) : (c.id === 'hover' ? d.pbs.hover_score : d.pbs[c.id])) > 0).length;
      const tot = T?.totals();
      const out: Stat[] = [
        ['sun', 'cy', playTime(d.playTime), 'Time played'],
        ['rise', 'gold', String(d.level), 'Level'],
        ['broken', '', fmt(robots), 'Robots broken'],
        ['skull', '', T ? `${bossN}<em>/${wanted.length}</em>` : String(d.kills.titan ?? 0), 'Elites & bosses'],
        ['medal', 'gold', `${medals}<em>/${COURSE_PARS.length}</em>`, 'Course medals'],
        ['star', 'gold', fmt(st.flag('evt_cratefall')), 'Supply drops'],
        ['book', 'cy', tot ? `${Math.floor((100 * tot.n) / Math.max(1, tot.of))}<em>%</em>` : '—', 'Tally Book'],
      ];
      // the count of downs is only shown when the save kept it from its first minute
      if (st.flag('deaths_kept')) out.push(['shield', 'dim', fmt(st.flag('deaths')), 'Times down']);
      else out.push(['quests', 'green', fmt(Object.values(d.quests).filter((q) => q.state === 'done').length), 'Jobs done']);
      return out;
    };

    const render = () => {
      const who = esc(d.name || 'Rook');
      if (release) {
        host.body.innerHTML = `<div class="zc-rest" role="dialog" aria-label="Shift complete">
          <div class="zc-signoff" role="status">
            <small>Brasswick · Last Shift</small>
            <b>${g.env.isNight() ? 'Good night' : 'Until next time'}, ${who}.</b>
            <p>${icon('check', 16)} Progress saved. Safe to close.</p>
          </div>
          <button type="button" class="pn-btn" data-a="resume">Resume<kbd>Enter</kbd></button>
        </div>`;
        host.body.scrollTop = 0;
        return;
      }
      const list = stats();
      const note = first ? (st.flag('shift_party') ? 'The crew is dancing in the square.' : 'Your shift is over.')
        : st.flag('shift_bell') ? 'The Titan’s heart keeps time over Brasswick.' : 'Repair the clock to give the Titan’s heart a home.';
      host.body.innerHTML = `<div class="zc${first ? ' first' : ''}"><div class="zc-card bev" role="dialog" aria-label="Zone complete">
        <div class="zc-head">
          <div class="zc-kick">${icon('trophy', 16, 2.2)}<span>Zone complete</span></div>
          <div class="tt-word" data-w="CRATEFALL">CRATEFALL</div>
          <div class="tt-rule"><i></i></div>
          <div class="tt-sub">Last Shift</div>
          <p class="zc-line">${st.flag('shift_bell') ? 'The clock strikes again.' : 'Hob rings the bell by hand.'} All four hundred and twelve accounted for, ${who}.</p>
          <div class="zc-entry" aria-live="polite">${entry()}</div>
        </div>
        <div class="zc-stats">${list.map(([ic, tone, fig, label], i) => `<div class="zc-st bev" style="--i:${i}"><div class="pn-disc sm ${tone}">${icon(ic, 17, 2.2)}</div><div class="grow"><b>${fig}</b><small>${label}</small></div></div>`).join('')}</div>
        <div class="zc-foot">
          ${saveFailed ? '<p class="zc-warning" role="alert">Couldn’t confirm the save. Keep this page open and try again.</p>'
              : `<div class="pn-note c">${note}</div>`}
          <div class="zc-choices">
            ${first ? `<button type="button" class="pn-btn lg" data-a="finish" aria-keyshortcuts="F">${saveFailed ? 'Retry save' : 'Finish for now'}<kbd>F</kbd></button>` : ''}
            <button type="button" class="pn-btn lg" data-a="done" aria-keyshortcuts="Enter">${arg?.over ? 'Back to Tally Book' : 'Back to the yard'}<kbd>Enter</kbd></button>
          </div>
        </div>
      </div></div>`;
    };

    // the fanfare: the victory sting, then the victory cadence in place of the town's music; a stamp as each number lands
    if (first) {
      g.sfx('victory', { vol: 1 });
      musicT = window.setTimeout(() => { g.musicOverride = 'victory'; }, 2300);
      g.haptic?.(60);
    } else g.sfx('tally_set', { vol: 0.8 });
    if (!calm()) for (let i = 0; i < 8; i++) g.sfx('tally_stamp', { vol: 0.32, pitch: 1 + i * 0.03, delay: (first ? 0.75 : 0.3) + i * 0.11 });

    const endMusic = () => {
      clearTimeout(musicT);
      if (g.musicOverride === 'victory') g.musicOverride = null;
    };
    const act = (a: string) => {
      if (release) {
        if (a === 'resume') host.close();
        return;
      }
      if (a === 'stamp412') stamp();
      if (a === 'done') { g.sfx('ui_click'); host.close(); }
      if (a !== 'finish' || !first) return;
      // An early tap waits for the same visible-frame receipt as the normal
      // end card. Do not create an extra unlock or write on a Tally replay.
      if (presented && !st.flag('zone_card')) { awaitingExit = true; return; }
      awaitingExit = false;
      saveFailed = !st.flag('zone_card') || d.quests.q_titan?.state !== 'done' || !st.saveForExit();
      if (saveFailed) {
        g.sfx('ui_deny');
        render();
        host.body.scrollTop = host.body.scrollHeight;
        return;
      }
      endMusic();
      g.sfx('ui_click');
      release = holdSquare(g);
      render();
    };
    const onKey = (e: KeyboardEvent) => {
      const code = inputCode(e);
      if (e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
      if (!(first && code === 'KeyF') && !['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(code)) return;
      // the game's own handler must not see these: Space would be a jump the moment the card goes
      e.preventDefault(); e.stopImmediatePropagation();
      if (code === 'KeyE') act('stamp412');
      else if (code === 'KeyF') act('finish');
      else act((e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-a]')?.dataset.a ?? (release ? 'resume' : 'done'));
    };
    window.addEventListener('keydown', onKey, true);

    return {
      render,
      update() {
        if (!presented) return;
        // The sheet and the card fade independently. Require a visible
        // frame between two panel ticks, including with motion disabled.
        const card = host.body.querySelector<HTMLElement>('.zc-card');
        const sheet = card?.closest<HTMLElement>('.pn-sheet');
        if (document.hidden || !card?.isConnected || !sheet?.parentElement?.classList.contains('on')
          || card.offsetWidth <= 0 || card.offsetHeight <= 0 || Number(getComputedStyle(sheet).opacity) < .5
          || Number(getComputedStyle(card).opacity) < .5) { visibleFrame = false; return; }
        if (!visibleFrame) { visibleFrame = true; return; }
        presented(); presented = undefined;
        if (awaitingExit) act('finish');
      },
      dispose() {
        window.removeEventListener('keydown', onKey, true);
        release?.();
        endMusic();
      },
      act,
    };
  },
};

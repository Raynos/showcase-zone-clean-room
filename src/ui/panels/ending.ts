import { COURSE_PARS, medalOf } from '../../data/overtime';
import type { Tally } from '../../systems/tally';
import { icon } from '../icons';
import { calm, esc, playTime, type PanelSpec } from './common';
import './ending.css';

/** The run's numbers, read from the save: [icon, disc tone, figure, label]. */
type Stat = [string, string, string, string];

const fmt = (n: number) => n.toLocaleString('en-US');

/**
 * The zone-complete card (systems/ending.ts): the zone's name, one line from Brasswick, and the run's
 * numbers as eight tiles, every figure from the save. One button returns to play. Drawn from the panel
 * kit (a bevelled card on the sheet's own linen, stat discs, the primary button) over the scene: on a phone
 * upright a single column, on its side the title beside the numbers, on a desktop four tiles a row.
 */
export const endingPanel: PanelSpec = {
  title: 'Zone complete', icon: 'trophy', cls: 'dialog zc-sheet',
  make(host, arg) {
    const g = host.game, st = g.state, d = st.d, first = !!arg?.first;
    const T = (g as unknown as { tally?: Tally }).tally;
    let musicT = 0;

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
      const list = stats(), who = esc(d.name || 'Rook');
      host.body.innerHTML = `<div class="zc${first ? ' first' : ''}"><div class="zc-card bev" role="dialog" aria-label="Zone complete">
        <div class="zc-head">
          <div class="zc-kick">${icon('trophy', 16, 2.2)}<span>Zone complete</span></div>
          <div class="tt-word" data-w="CRATEFALL">CRATEFALL</div>
          <div class="tt-rule"><i></i></div>
          <div class="tt-sub">The Proving Yard</div>
          <p class="zc-line">Fifteen metres of crates, broken. Brasswick will be telling it for years, ${who}.</p>
        </div>
        <div class="zc-stats">${list.map(([ic, tone, fig, label], i) => `<div class="zc-st bev" style="--i:${i}"><div class="pn-disc sm ${tone}">${icon(ic, 17, 2.2)}</div><div class="grow"><b>${fig}</b><small>${label}</small></div></div>`).join('')}</div>
        <div class="zc-foot">
          <div class="pn-note c">The yard never stops: overtime at the portals, backhaul at the board, the Long Shift at the gauntlet.</div>
          <div class="pn-btn pri lg" data-a="done">Back to the yard<kbd>Enter</kbd></div>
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

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !(e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) return;
      // the game's own handler must not see these: Space would be a jump the moment the card goes
      e.preventDefault(); e.stopImmediatePropagation();
      host.close();
    };
    window.addEventListener('keydown', onKey, true);

    return {
      render,
      dispose() {
        window.removeEventListener('keydown', onKey, true);
        clearTimeout(musicT);
        if (g.musicOverride === 'victory') g.musicOverride = null;
      },
      act(a) { if (a === 'done') { g.sfx('ui_click'); host.close(); } },
    };
  },
};

import type { Btn } from '../core/input';
import type { Game } from '../game';
import { OVERDRIVE_LEVEL, SLOT3_LEVEL } from '../data/weapons';
import { icon } from './icons';
import { aliases, climbHint, jumpHint, keyFor, recenterKey, skillKeys, viewKey } from './bindings';

function aimHint(g: Game) {
  const hold = g.state.d.settings.adsMode === 'hold';
  return g.hud.touchUi ? (hold ? 'Hold Aim' : 'Tap Aim') : (hold ? 'Hold right mouse' : 'Right-click');
}

export function rangedHint(g: Game) {
  const touch = g.hud.touchUi;
  switch (g.state.weapon.kind) {
    case 'bow': return touch ? 'Hold the bow to draw. Drag to aim, release to shoot.' : 'Hold left mouse to draw. Release to shoot.';
    case 'crossbow': return aimHint(g) + ' to zoom. Hold ' + (touch ? 'Fire' : 'left mouse') + ' for a stream of bolts.';
    default: return aimHint(g) + ' to steady. ' + (touch ? 'Tap Fire' : 'Left-click') + ' once per shot.';
  }
}

/** Put the current weapon or activity first. Touch layouts can also have a keyboard attached. */
export function controlHelp(g: Game, orbit: boolean) {
  const touch = g.hud.touchUi, st = g.state, { settings, level } = st.d;
  const shooter = g.combat.stance === 'shooter', weapon = st.weapon.kind;
  const mode = g.player.mode?.name, mounted = mode === 'ride' || mode === 'board';
  const rows: string[] = [];
  const row = (what: string, how: string) => rows.push(`<div><b>${what}</b><span>${how}</span></div>`);
  // The panel hides kbd outside desktop layouts. The controls list has compact caps of its own.
  const cap = (key: string) => g.hud.layout.form === 'desktop' ? `<kbd>${key}</kbd>` : `<em>${key}</em>`;
  const key = (action: Btn) => cap(keyFor(action, shooter));
  const glyph = (id: string) => icon(id, 15, 2.2);
  const jump = touch ? jumpHint(g) : key('jump');
  const skills = skillKeys(shooter).map(cap);

  // The saved state stays 'active' until hand-in, even with all three nests counted.
  const count = st.d.track === 'b1_holes' && g.quests.status('b1_holes') === 'active';
  const photo = st.d.track === 'b6_slip' && st.d.quests?.b6_slip?.state === 'active' && !st.d.quests.b6_slip.prog[0];
  if (!mode && (count || photo)) {
    const view = g.cameraRig.view === 'first' ? '' : (touch ? 'Wheel → First person. ' : cap(viewKey) + ' for first person. ');
    const subject = count ? 'From the lookout, center the gold nest' : 'From the tripod, center Foreman Unit 7';
    row(count ? 'Nest lookout' : 'Photograph', view + subject + ' until the ring fills. No shot needed.');
  }
  if (mode === 'ride') {
    row('Horse', touch ? 'Push fully to gallop. Tap the horse or use the wheel to dismount.' : `${key('sprint')} gallop · ${key('mount')} dismount`);
  } else if (mode === 'board') {
    row('Board', touch ? 'Get moving, then jump. Tap the board or use the wheel to step off.' : `${jump} ollie · ${key('mount')} step off`);
    row('Park tricks', touch ? `In the air, ${glyph('spin')} kickflip · ${glyph('star')} grab · ${glyph('dodge')} backflip`
      : `${skills[0]} kickflip · ${skills[1]} grab · ${key('dodge')} backflip`);
  } else if (mode === 'climb' || mode === 'ladder') {
    row(mode === 'climb' ? 'Wall' : 'Ladder', climbHint(g, mode === 'climb'));
  } else if (mode === 'grapple' || mode === 'zipline') {
    row('Release', mode === 'zipline' ? `${jump} to drop off once moving` : `${jump} to release a swing`);
  }
  if (!mode) {
    if (g.combat.holstered) {
      row('Draw', touch ? 'Tap Attack or choose Draw in the wheel.' : `${key('holster')} or left-click to draw your weapon`);
    } else if (shooter) {
      row(weapon === 'crossbow' ? 'Crossbow' : weapon === 'bow' ? 'Bow' : 'Rifle', rangedHint(g));
      if (weapon === 'bow') row('Aim', aimHint(g) + ' to zoom in.');
      else row('Reload', (touch ? (orbit ? 'Wheel → Reload' : 'Tap Reload') : key('reload')) + ' · automatic when empty');
      if (touch) row('Fine aim', 'Drag to turn. While aiming, use the second trigger above the stick.');
    } else {
      row('Melee', (touch ? 'Tap Attack' : 'Left-click') + ' to chain hits. Hold for a heavy strike.');
      row('Target', touch ? 'Tap a robot to pick it. Tap the bar to cycle attackers. Hold the bar to release.'
        : key('target') + ' cycle attackers · ' + key('releaseTarget') + ' or middle-click to release');
    }
    if (!g.combat.holstered) {
      const bindings = g.combat.skillSlots.map((skill, i) => {
        if (!skill && (i !== 2 || level >= SLOT3_LEVEL)) return '';
        const name = skill?.name ?? `Level ${SLOT3_LEVEL}`;
        const button = touch ? glyph(skill?.icon ?? 'lock') : skills[i];
        return `<i class="binding">${button} ${name}</i>`;
      }).join(' ');
      const fan = touch && shooter && !orbit;
      row(shooter ? 'Ranged skills' : 'Melee skills', `<span class="bindings">${bindings}</span>` + (fan ? 'Hold the first skill for the others.' : ''));
      row('Overdrive', (level < OVERDRIVE_LEVEL ? `Level ${OVERDRIVE_LEVEL} · ` : '') + (touch ? 'Tap the gold button' : key('overdrive')) + ' when the ring fills in combat');
    }
  }
  row('Repair kit', touch ? (mounted ? 'Wheel → Heal Kit while mounted.' : `${glyph('potion')} Tap the flask below ${!shooter ? 'Attack' : weapon === 'bow' ? 'Draw' : 'Fire'}. The number shows kits left.`) : key('potion') + ' use a kit');
  if (touch) {
    const handle = g.hud.wheelHandle;
    const press = handle === '•••' ? handle : handle === 'prompt' ? 'the prompt' : 'the ' + handle + ' button';
    row('Quick wheel', `Hold ${press}. Slide to a choice and release.`);
    row('View', `${glyph('recenter')} Center · Tap Route to face the road. Hold forward as you tap to turn your run · Wheel → ${glyph('eye')} change view` + (shooter && !mode ? '. Ranged weapons use first person.' : ''));
    row('Move', 'Slide low on the ' + (settings.lefty ? 'right' : 'left') + '. Return to your starting point to stop.' + (mode ? '' : ' Push fully to sprint outside combat.'));
    row('Look', 'Drag elsewhere to turn. Pinch to zoom.');
    row('Interact', 'Tap the prompt to talk or use an object.');
    if (!mode) {
      if (st.d.loadout[1]) row('Swap', 'Tap the other weapon or pick it in the wheel.');
      if (!g.combat.holstered) row('Holster', 'Choose Holster in the wheel outside combat.');
    }
  } else {
    row('Menus', `${cap(aliases('quests'))} quests · ${key('map')} map · ${key('menu')} settings`);
    row('Camera', `${cap(recenterKey)} recenter · ${cap(viewKey)} change view · On foot, ${cap(recenterKey)} faces the route. Hold forward as you press it to turn your run` + (shooter && !mode ? ' · ranged weapons use first person' : ''));
    row('Move', ['W', 'A', 'S', 'D'].map(cap).join(' ') + ' or arrows' + (mode ? '' : ' · ' + key('sprint') + ' sprint'));
    row('Look', 'Click to capture the mouse · wheel to zoom · ' + key('menu') + ' to release');
    row('Interact', key('interact') + ' talk or use');
    if (!mode) row('Weapons', `${key('swap')} swap with a second weapon · ${key('holster')} holster or draw`);
  }
  if (!mode || mode === 'ride') {
    row('Jump', jump + (touch && shooter && !orbit && !mounted ? ' · stop aiming first' : mounted ? ' over fences' : ' · jump again in midair'));
    if (!mode) row('Roll', touch ? glyph('dodge') + ' Roll through a hit.' : cap(aliases('dodge')) + ' roll through a hit');
  }
  if (!mode && (st.flag('grapple_call') || st.flag('course_grapple'))) {
    row('Grapple', (touch ? 'Tap Grapple' : key('grapple')) + ' on a lit ring or robot. ' + jump + ' releases a swing.');
  }
  if (!mode) row('Mount', touch ? 'Once earned, tap the horse or board, or find it in the wheel.' : `${key('mount')} mount · ${key('board')} board once earned`);
  if (touch) row('Menus', glyph('menu') + ' Open the corner menu for quests, gear and settings.');
  else row('Character', `${key('char')} character · ${cap(aliases('bag'))} pack · ${key('tally')} tally book`);
  return rows.join('');
}

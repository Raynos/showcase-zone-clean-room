import { KEYMAP, keyAction, type Btn } from '../core/input';
import type { Game } from '../game';

/** Invert the dispatch table once per stance. Keep letter shortcuts ahead of
 * modifiers and number-row aliases. The first binding is the small keycap. */
function labels(shooter: boolean) {
  const result: Partial<Record<Btn, string[]>> = {};
  const codes = Object.keys(KEYMAP).sort((a, b) => Number(b.startsWith('Key')) - Number(a.startsWith('Key')));
  for (const code of codes) {
    const action = keyAction(code, shooter);
    if (!action) continue;
    const label = code.replace(/^(Key|Digit)/, '').replace(/^Shift(Left|Right)$/, 'Shift').replace('ControlLeft', 'Left Ctrl').replace('Escape', 'Esc').replace('Backquote', '` ~');
    const list = result[action] ??= [];
    if (!list.includes(label)) list.push(label);
  }
  return result;
}
const melee = labels(false), ranged = labels(true);
export function keyFor(action: Btn, shooter = false) {
  return (shooter ? ranged : melee)[action]?.[0] ?? '';
}
export function aliases(action: Btn) { return melee[action]?.join(' / ') ?? ''; }
const skills = (shooter: boolean) => [keyFor('skill1', shooter), keyFor('skill2', shooter), keyFor('skill3', shooter)] as const;
const meleeSkills = skills(false), rangedSkills = skills(true);
export const skillKeys = (shooter: boolean) => shooter ? rangedSkills : meleeSkills;
// These are handled separately in ViewSystem, outside the gameplay button map.
export const viewKey = 'V', recenterKey = 'N';

export function jumpHint(g: Game) {
  if (!g.hud.touchUi) return keyFor('jump');
  if (g.player.mode?.name === 'ride' || g.player.mode?.name === 'board') return 'Jump';
  return g.hud.layout?.acts.wheel?.includes('jump') ? 'Wheel → Jump' : 'Jump';
}

/** Once per surface type. Drop queued help when the player is back on the ground. */
export function climbTips(g: Game) {
  const seen = new Set<string>();
  return () => {
    const mode = g.player.mode?.name;
    if ((mode !== 'climb' && mode !== 'ladder') || seen.has(mode)) return;
    seen.add(mode);
    g.hud.toast('Climbing', 'info', () => g.player.mode?.name === mode ? climbHint(g, mode === 'climb') : '');
  };
}

export function climbHint(g: Game, wall: boolean) {
  const move = g.hud.touchUi ? (wall ? 'Stick to climb or traverse' : 'Stick up or down')
    : (wall ? 'W/S climb · A/D traverse' : 'W up · S down');
  return `${move} · ${jumpHint(g)} to let go`;
}

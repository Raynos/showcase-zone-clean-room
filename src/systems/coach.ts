import type { Game, System } from '../game';
import type { Mob } from './mobs';
import { keyFor, recenterKey, skillKeys } from '../ui/bindings';
import { rangedHint } from '../ui/control-help';
import { icon } from '../ui/icons';
import { screenBusy } from './intro';
const ranged = (g: Game) => ['bow','rifle','crossbow'].includes(g.state.weapon.kind);
const yard = (g: Game) => !g.interior && g.player.pos.x > 12;
function teachingRam(g:Game) {
  const t = (g.bossMob ?? g.combat.target) as Mob | null;
  return !!g.combat.skiddingRam || t?.mech?.kind === 'ram' && t.atk?.type === 'charge';
}
function teachHook(g:Game) {
  return yard(g) && g.state.weapon.id==='rebar_pike' && g.combat.enabled && !g.combat.holstered &&
    !g.player.mode && !g.combat.inCombat && !g.combat.busy && g.combat.skillSlots.some(s=>s?.id==='sweep');
}
function teachCombo(g: Game) {
  if (ranged(g) || !g.combat.enabled || teachingRam(g) || g.combat.guardRoll ||
      g.combat.counterFraction > 0 || g.combat.perfectT > 0 || g.player.rolling) return false;
  // A player can reach Gatecrasher before ever attacking. The light
  // string is the one move its larvae resist.
  const t = g.combat.target as Mob | null;
  return !t?.mech?.shielded && !t?.summoner?.mech?.shielded;
}
function teachDodge(g: Game) {
  // First guards put a cue directly on the ready button. A general
  // explanation over the fighter can land after the strike it describes.
  if (g.mobs.list?.some(m => m.aggro && m.kind === 'mite' && m.camp?.def.band === 1)) return false;
  // The ram teaches the exact direction and moment to roll in its strip.
  const t = (g.bossMob ?? g.combat.target) as Mob | null;
  return g.mobs.inCombat > 0 && t?.mech?.kind !== 'ram' && !g.mobs.finishers?.offer;
}

/**
 * `at` is the control the tip teaches: the HUD pulses it while the tip is up (hud.tip). `when`, if
 * given, must still hold when the tip's turn comes, or it goes back unshown to fire another time
 * (a kit tip queued in a fight must not appear at full health with no kit button on screen).
 */
type Words = string | ((g: Game) => string);
interface Tip { id: string; touch: Words; desk: Words; title: string; at?: string; when?: (g: Game) => boolean }
/** a key cap for a desktop's wording, a control's own glyph for a phone's */
const K = (k: string) => `<kbd>${k}</kbd>`, G = (id: string) => icon(id, 14, 2.3);
function wording(t: Tip, g: Game) {
  const words = g.hud.touchUi ? t.touch : t.desk;
  return typeof words === 'string' ? words : words(g);
}
const TIPS: Record<string, Tip> = {
  hook: { id:'hook', title:'Rebar Hook', at:'attack', when:teachHook,
    touch:`Tap Attack once. Hold, then release to pull. ${G('sweep')} Great Sweep pushes back.`,
    desk:g=>`Click once. Hold, then release to pull. ${K(skillKeys(false)[g.combat.skillSlots.findIndex(s=>s?.id==='sweep')])} pushes back.` },
  center: { id: 'center', title: 'Target out of view', at: 'focus',
    when: g => g.hud.needsCenter && !g.engage.danger && !g.mobs.finishers?.offer && !teachingRam(g),
    touch: 'Tap Center to face it again.', desk: `Press ${K(recenterKey)} to face it again.` },
  move: { id: 'move', title: 'Getting around', at: 'stick', when: g => g.mobs.inCombat === 0, touch: 'Slide here to walk. Return to stop. Drag elsewhere to look.', desk: `${K('W')}${K('A')}${K('S')}${K('D')} move, the mouse looks. ${K(keyFor('sprint'))} sprints.` },
  quest: { id: 'quest', title: 'Find work', when: (g) => Object.keys(g.state.d.quests).length === 0, touch: 'A yellow ! means a job. Walk up and tap the prompt.', desk: `A yellow ! means a job. Walk up and press ${K(keyFor('interact'))}.` },
  gate: { id: 'gate', title: 'The live yard', when: yard, touch: 'East of the Blast Wall the robots are hostile.', desk: 'East of the Blast Wall the robots are hostile.' },
  fight: { id: 'fight', title: 'Fighting', at: 'attack', when: teachCombo, touch: 'Tap to strike. Hold and release for a heavy hit.', desk: `Left-click to strike. Hold for a heavy hit. ${K(keyFor('target'))} cycles targets. ${K(keyFor('menu'))} frees the mouse.` },
  dodge: { id: 'dodge', title: 'Read the floor', at: 'dodge', when: teachDodge, touch: 'Tap Roll to get out of the red zone.', desk: `Red on the ground? Roll out with ${K(keyFor('dodge'))}.` },
  kit: { id: 'kit', title: 'Repair kits', at: 'kit', when: (g) => !g.player.dead && g.state.count('kit') > 0 && g.state.d.hp < g.state.maxHp * 0.6, touch: 'Low health. Tap Kit to heal.', desk: `Low on health? ${K(keyFor('potion'))} uses a repair kit.` },
  skills: { id: 'skills', title: 'Skills', at: 'skill1', when: g => g.combat.enabled && !g.player.mode && !g.combat.holstered, touch: g => g.hud.layout?.acts.fan ? 'Tap the cyan skill. Hold it for more skills.' : 'Cyan skills cost energy. Tap one to use it.',
    desk: g => `${skillKeys(g.combat.stance === 'shooter').slice(0, 2).map(K).join(' ')} use skills. Watch your energy.` },
  level: { id: 'level', title: 'Level up', touch: 'New weapons open by level at the shop.', desk: 'New weapons open by level at the shop.' },
  swap: { id: 'swap', title: 'Two weapons', at: 'swap', when: g => !!g.state.d.loadout[1] && !g.player.mode, touch: 'Tap the weapon chip to switch. Hold it for the wheel.', desk: `${K(keyFor('swap'))} switches between your two weapons.` },
  ranged: { id: 'ranged', title: 'Ranged weapons', at: 'attack', when: g => g.combat.enabled && ranged(g) && !g.combat.holstered && !g.player.mode && !teachingRam(g), touch: rangedHint, desk: rangedHint },
  elite: { id: 'elite', title: 'Gate elite', when: g => yard(g) && !g.state.flag('gate_g12'), touch: 'An elite holds each band gate. Break it to pass.', desk: 'An elite holds each band gate. Break it to pass.' },
  night: { id: 'night', title: 'Night shift', when: g => yard(g) && g.env.isNight(), touch: 'Night shift: tougher robots, better salvage.', desk: 'Night shift: tougher robots, better salvage.' },
};

/**
 * One-time contextual tips for a first playthrough. Each shows once per save, in the HUD's notice
 * lane (hud.tip): worded for the controls that are on screen, with the control it teaches pulsing.
 */
export class Coach implements System {
  private current: Tip | null = null;
  private currentText = '';
  private queue: Tip[] = []; private gap = 2; private t = 0; private killN = 0;
  constructor(private game: Game) {
    const ev = game.state.events, st = game.state;
    ev.on('reach', (r) => { if (r.place === 'b1') { this.tip('fight'); this.tip('gate'); } });
    ev.on('kill', (k) => { if (++this.killN >= 3) this.tip('skills'); if (k.variant === 'elite') this.done('elite'); });
    ev.on('levelUp', (l) => { if (l.level === 2) this.tip('level'); });
    ev.on('equip', () => { if (st.d.loadout[1]) this.tip('swap'); const k = st.weapon.kind; if (k === 'bow' || k === 'rifle' || k === 'crossbow') this.tip('ranged'); });
    game.addSystem(this);
  }
  private done(id: string) {
    const st = this.game.state;
    if (!st.flag('tip_' + id)) st.setFlag('tip_' + id);
    if (this.current?.id === id) {
      if (this.game.hud.notices.state.on === this.current.title) this.game.hud.notices.dismissTip();
      this.current = null;
    }
  }
  tip(id: string) {
    const st = this.game.state, t = TIPS[id];
    if (!t || st.flag('tip_' + id) || this.queue.includes(t)) return;
    if (id === 'kit') this.queue.unshift(t);
    else this.queue.push(t);
  }
  update(_dt: number, rdt: number) {
    const g = this.game, st = g.state;
    if (screenBusy(g) || g.player.dead || !g.player.controllable || g.hud.away) return;
    // Demonstrated actions need no lesson, even if a queued tip has never
    // reached the notice lane. Stop a visible hint as soon as it is stale.
    if (this.current && (g.hud.notices.state.on !== this.current.title ||
      (this.current.when && !this.current.when(g)) || (this.current.at && !g.hud.canTeach(this.current.at)))) {
      this.done(this.current.id);
    }
    if (this.current) {
      const text = wording(this.current, g);
      if (text !== this.currentText) { g.hud.notices.refreshTip(text); this.currentText = text; }
    }
    // Touching down can be an inspection. Wait for a direction outside
    // the stick dead zone, including a tap already released this frame.
    const input = g.input;
    if (!input.uiCapture && (input.moveX || input.moveY || (input.holdingMove && !input.stick?.active))) this.done('move');
    if (g.player.rolling) this.done('dodge');
    if (g.combat.potionCd > 0) this.done('kit');
    if (g.combat.skillRunning || g.combat.cd1 > 0 || g.combat.cd2 > 0) this.done('skills');
    if (g.combat.enabled && (g.input.down('attack') || g.input.down('fire2'))) {
      this.done('fight');
      if (ranged(g)) this.done('ranged');
    }
    if (g.input.down('swap') && st.d.loadout[1]) this.done('swap');
    if (g.combat.hookOpen) this.done('hook');
    else if (!st.flag('tip_hook') && teachHook(g)) this.tip('hook');
    this.t += rdt;
    // situational triggers
    if (this.t > 9 && this.t < 25) this.tip('move');
    if (this.t > 22 && g.zoneName) this.tip('quest');
    if (g.hud.needsCenter && !st.flag('tip_center')) this.tip('center');
    if (g.mobs.inCombat > 0 && this.t > 3) this.tip('dodge');
    if (st.d.hp < st.maxHp * 0.45 && st.count('kit') > 0 && !st.flag('tip_kit') && g.hud.canTeach('kit')) {
      if (this.current) this.done(this.current.id);
      this.tip('kit'); this.gap = 0;
    }
    if (g.env.isNight() && !g.interior && g.player.pos.x > 12) this.tip('night');
    if (!g.interior && g.player.pos.x > 12 && st.d.level >= 2 && g.mobs.inCombat === 0) this.tip('elite');
    // the first tip in the queue that the lane will take now: one that is not about a control waits out a fight
    this.gap -= rdt;
    // The lookout already teaches a sequence above the reticle.
    if (this.gap > 0 || g.hud.slots?.timer?.dataset.scope !== undefined) return;
    for (let i = 0; i < this.queue.length; i++) {
      const t = this.queue[i];
      if (st.flag('tip_' + t.id) || t.when && !t.when(g)) { this.queue.splice(i--, 1); continue; }
      if (t.at && !g.hud.canTeach(t.at)) continue;
      const text = wording(t, g);
      if (!g.hud.tip({ title: t.title, text, at: t.at, secs: 6 })) continue;
      this.queue.splice(i, 1);
      st.setFlag('tip_' + t.id);
      this.current = t; this.currentText = text;
      this.gap = 8;
      g.sfx('ui_tab', { vol: 0.6 });
      break;
    }
  }
}

import { recenterKey, skillKeys } from './bindings';
import { Vector3 } from 'three';
import { CHARGE_LV, CHARGE_MIN, SPEAR, SWORD } from '../data/moves';
import type { Game } from '../game';
import type { Mob } from '../systems/mobs';
import { swingReach, withinStep } from '../systems/melee-intent';
import { broodTarget, type GateLesson } from '../systems/mechanics/gateLesson';
import { Deadline } from '../systems/mechanics/tricks';
import type { Cling, Encore, Fuse, Glass, Grudge, Guard, Link, Overheat, PlayDead, RivetRing } from '../systems/mechanics/tricks';
import type { WardenExam } from '../systems/mechanics/exam';
import { icon } from './icons';
import { broodFrame } from './encounter';

/**
 * What an elite's or a boss's signature mechanic is doing right now, in the HUD's words (docs/HUD.md, "Elites and
 * bosses on the frame"; the mechanics themselves are docs/COMBAT.md, "Elites and bosses"). One state at a time:
 *
 *   weak    it is open: a vent, a dropped guard, a cracked plate. Strike now.
 *   rage    it has turned the fight up: overtime after a missed deadline, a grudge.
 *   shield  hits are being turned: a shell, a plate, a guard, links.
 *   timer   something is counting: a deadline, a fuse, heat, a question.
 *   note    a neutral instruction. A puzzle may include its subject.
 *
 * `answer` is what to do about it in a few words: it fits the one line under the health bar on a phone.
 */
export interface MechRead {
  kind: 'weak' | 'rage' | 'shield' | 'timer' | 'note';
  /** the state's word and glyph, or '' when no chip is needed */
  word: string; ic: string;
  /** a count on the chip: how full the clock is (0 to 1), or pips lit of three */
  frac?: number; pips?: number;
  /** whole seconds left, written after the word ("Grounded 2 s") */
  secs?: number;
  /** the chip shakes once: a wrong answer */
  shake?: boolean;
  /** a point in the world the answer is at: marked at the screen's edge while it is out of view */
  at?: { x: number; y: number; z: number };
  answer: string;
  /** A currently usable touch control for this counter. */
  action?: string;
}

/** how long each open robot's stun was when it began, so the chip's edge drains from full */
const STUN = new WeakMap<Mob, number>();
/** A trick's opening is a stun that takes extra damage (docs/COMBAT.md): how much of it is left. */
function opening(m: Mob): { left: number; frac: number } | null {
  if (m.state !== 'stun' || m.stunTaken <= 1) { STUN.delete(m); return null; }
  const left = Math.max(0, 0.6 - m.stT), full = Math.max(STUN.get(m) ?? 0, left);
  STUN.set(m, full);
  return { left, frac: full > 0 ? left / full : 0 };
}

/** The answer in a few words, by mechanic or trick (the long form is the robot's introduction, mechanics/roster.ts). */
const ANSWER: Record<string, string> = {
  plumb: 'Take cover, or cut the beam', plate: 'Crack it: a breaker or a full shot', bulwark: 'Get behind it',
  deadline: 'Break it before the whistle', joust: 'Dodge the lance into a wall', overheat: 'Back off the vent, then strike', rivetring: 'Stay inside the ring', playdead: 'Hit it while it lies there',
  forks: 'Roll through the forks late', glass: 'Dodge the dive', fuse: 'Snuff the fuse at its tank', encore: 'Hit the drum, or close in', cling: 'Snap the line: a heavy blow',
  grudge: 'Break it to settle the grudge', guard: 'Wait out the guard', link: 'Roll through the lines',
};
const NOW = 'Strike now';
const projected = new Vector3();

function offscreen(g: Game, m: Mob) {
  if (!g.camera) return;
  const p = m.center(projected).project(g.camera);
  if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1) return m.center(new Vector3());
}

function canAct(g: Game) {
  const p = g.player;
  return g.combat.enabled !== false && !g.combat.skillRunning &&
    (!p || (p.controllable !== false && !p.dead && !p.down && !(p.stunT > 0) && (!p.mode || p.mode.canAttack)));
}

/** The shell is powered by the little mites. Offer one usable move from
 * the player's current bar. A held attack still works while it recharges. */
function broodAnswer(g: Game, m: Mob, r: MechRead) {
  const c = g.combat;
  const target = broodTarget(g, m);
  if (target.behind) r.at = target.behind.center(new Vector3());
  else if (!target.visible) return 'Wait for the hatch';
  if (c.kind !== 'sword' && c.kind !== 'spear') {
    if (c.holstered) return 'Draw your weapon';
    if (!target.visible || c.shooter.aim?.h !== target.visible) return 'Aim at a larva';
    if (c.shooter.reloading) return 'Keep aim on larva';
    if (c.shooter.drawing) return 'Release to shoot';
    if (g.hud.touchUi && canAct(g) && g.hud.canTeach?.('fire')) r.action = 'fire';
    return 'Shoot the larva';
  }
  // Once the blade is coiled, finish teaching this press even if a
  // different skill lights up. A release is never another tap.
  if ((g.player.pose?.charge ?? 0) >= CHARGE_MIN / CHARGE_LV[1] && g.input.down('attack')) {
    return c.inBroodRange(m) ? 'Release to hit' : 'Move closer';
  }
  if (c.skillRunning) return 'Focus on larvae';
  for (const [i, skill] of c.skillSlots.entries()) {
    if (skill && (skill.id === 'whirlwind' || skill.id === 'sweep') &&
        c.skillCd(skill.id) <= 0 && g.state.d.energy >= skill.energy) {
      if (!c.inBroodRange(m, skill.id)) continue;
      if (g.hud.touchUi) {
        if (canAct(g) && !g.player.rolling) r.action = 'skill' + (i + 1);
        return icon(skill.icon, 12, 2.4) + ' ' + skill.name;
      }
      return skillKeys(c.stance === 'shooter')[i] + ' · Sweep larvae';
    }
  }
  if (!c.inBroodRange(m)) return 'Close on a larva';
  if (g.hud.touchUi && canAct(g) && !g.player.rolling) r.action = 'attack';
  return g.hud.touchUi ? 'Hold Attack' : 'Hold left mouse';
}

function brokenRead(g: Game, m: Mob, word: string, answer: string): MechRead {
  const left = m.breakLeft;
  return {
    kind: 'weak', ic: 'broken', word, answer, at: offscreen(g, m),
    frac: left > 0 ? left / (left + m.stT) : undefined,
    secs: left > 0 ? Math.ceil(left) : undefined,
  };
}

function ramRead(g: Game, m: Mob, lesson: GateLesson | null): MechRead {
  const c = g.combat, p = g.player, touch = g.hud.touchUi;
  if (m.broken) {
    const r = brokenRead(g, m, 'Plate broken', NOW);
    if (lesson?.clean) { r.ic = 'check'; r.answer = 'Counter landed'; }
    return r;
  }
  if (m.atk?.type === 'charge') {
    if (c.canAnswer(m)) {
      lesson?.showSkid();
      const gun = c.stance === 'shooter', at = offscreen(g, m);
      const r: MechRead = { kind: 'weak', word: 'Skidding', ic: 'target', at,
        answer: 'Counter now', frac: c.counterFraction };
      if (!canAct(g)) return { ...r, answer: 'Recover first' };
      if (gun ? c.shooter.aim?.h !== m : at) {
        if (gun ? c.shooter.ads || c.aiming : c.target !== m) return { ...r, answer: 'Aim at Big Pallet' };
        r.answer = touch ? 'Turn to Big Pallet' : recenterKey + ' · Face Big Pallet';
        if (touch) r.action = 'focus';
        return r;
      }
      if (!gun && p && !withinStep(p.pos, m, swingReach((c.kind === 'spear' ? SPEAR : SWORD).counter, 0, p.grounded)))
        return { ...r, answer: 'Close the gap' };
      if (g.input?.down('attack') || gun && g.input?.down('fire2')) r.answer = touch ? 'Lift, then tap' : 'Release, then click';
      else if (m.breakImmune > 0) r.answer = 'Counter for damage';
      else r.answer = gun ? 'Fire to break the plate' : touch ? 'Tap to break plate' : 'Click to break plate';
      if (touch) r.action = gun ? 'fire' : 'attack';
      return r;
    }
    if (m.state === 'windup' || m.state === 'active') {
      const eta = m.forkArrival;
      if (eta === null || p && Math.abs(p.pos.y - m.pos.y) >= 2.2)
        return { kind: 'note', word: 'Ram', ic: 'dash', answer: 'Stay clear of lane' };
      // The machine still steers at Infinity. Once locked, the last
      // second drains to contact, with a distinct glyph at the roll cue.
      const frac = Math.min(1, eta);
      if (eta > .4) return { kind: 'timer', word: 'Ram', ic: 'dash', answer: 'Wait for the forks', frac };
      if (p?.rolling) return { kind: 'timer', word: 'Ram', ic: 'dodge', answer: 'Watch for skid', frac };
      if (!canAct(g) || p && (p.mode || p.rollCd > 0 || !p.grounded && p.airTime > .15))
        return { kind: 'rage', word: 'Ram', ic: 'dash', answer: 'Leave the lane', frac };
      return { kind: 'rage', word: 'Ram', ic: 'dodge', answer: 'Roll sideways now', frac, action: touch ? 'dodge' : undefined };
    }
  } else if (m.atk?.type === 'melee' && m.state === 'windup')
    return { kind: 'rage', word: 'Forks', ic: 'dash', answer: 'Step out of the arc' };

  if (lesson?.clean && m.breakImmune > 0)
    return { kind: 'note', word: 'Counter hit', ic: 'check', answer: 'Break on cooldown' };
  if (lesson?.reply && lesson.skidAge < 1.5) {
    // A fresh press spends the window before the blade or shot arrives.
    if (lesson.reply === 'expired')
      return { kind: 'shield', word: 'Skid ended', ic: 'shield', answer: touch ? 'Tap during skid' : 'Click during skid' };
    if (lesson.skidAge < .42) return { kind: 'note', word: 'Counter', ic: 'dash', answer: '' };
    return { kind: 'shield', word: 'Missed', ic: 'close', answer: lesson.reply === 'shot' ? 'Aim before firing' : 'Face Big Pallet' };
  }
  if (m.atk?.type === 'charge' && m.state === 'recover' && lesson?.skidAge === Infinity)
    return { kind: 'shield', word: lesson.caught ? 'Caught' : 'No skid', ic: 'shield', answer: 'Roll as forks reach you' };
  if (m.breakImmune > 0)
    return { kind: 'shield', word: 'Break locked', ic: 'lock', secs: Math.ceil(m.breakImmune), answer: 'Keep dealing damage' };
  return { kind: 'shield', word: m.hurtT < 1 ? '¼ stagger' : 'Plated', ic: 'shield', answer: 'Roll late, then counter' };
}

/** A held nameplate can still reveal the long form. Do not put the same
 * advice immediately underneath a visible target or boss answer. */
export function hasInlineCounter(g: Game, m: Mob) {
  if (g.hideHud || g.cameraRig.cine || !m.elite) return false;
  if (g.bossMob && g.bossMob !== m) return false;
  if (m.mech?.kind === 'brood' && broodFrame(g,m) === m) return true;
  return (m.isBoss || g.combat.target === m) && !!readMech(g, m)?.answer;
}

export function readMech(g: Game, m: Mob): MechRead | null {
  // Switching to an add must not erase the instruction that sent us there.
  if (m.summoner?.alive && m.summoner.mech?.kind === 'brood') m = m.summoner;
  if (m.alive && g.interior === 'locks' && g.hooks.activeLocksBoss?.() === m) {
    if (!m.targetable) return { kind: 'rage', word: 'Diving', ic: 'target', answer: 'Leave the ring' };
    if (!m.invuln && m.dmgTakenMul > .5) return { kind: 'weak', word: 'Stranded', ic: 'target', answer: NOW };
    return { kind: 'shield', word: 'Shell', ic: 'shield', answer: 'Wait for the dive' };
  }
  const mech = m.mech;
  let note: MechRead | null = null;
  if (mech) {
    const T = <X>(id: string) => mech.trick(id as never) as X | null;
    const first = mech.tricks[0]?.id ?? mech.kind ?? '';
    const ans = ANSWER[mech.kind ?? ''] ?? ANSWER[first] ?? '';
    const say = (kind: MechRead['kind'], word: string, ic: string, answer = ans, frac?: number, pips?: number): MechRead => ({ kind, word, ic, answer, frac, pips });
    // open first: the moment to hit outranks everything else it is doing. A stun that takes extra damage drains on the chip.
    const heat = T<Overheat>('overheat'), ring = T<RivetRing>('rivetring'), dead = T<PlayDead>('playdead'), enc = T<Encore>('encore'), grd = T<Guard>('guard');
    const op = opening(m);
    const now = (word: string, answer = NOW): MechRead => ({ kind: 'weak', word, ic: 'target', answer, frac: op?.frac, secs: op ? Math.ceil(op.left) : undefined });
    if (heat?.venting) return now('Venting');
    if (ring?.ringing) return say('weak', 'Front open', 'target', 'Stay inside the ring and strike');
    if (dead?.down) return say('weak', 'Playing dead', 'target', ANSWER.playdead);
    if (enc?.reloading) return now('Reloading');
    if (grd?.open) return now('Open');
    const lesson = mech.kind === 'ram' || mech.kind === 'brood' ? T<GateLesson>('gateLesson') : null;
    if (mech.kind === 'ram') return ramRead(g, m, lesson);
    if (m.elite?.id === 'gatecrasher' && !mech.shielded) {
      if (m.broken) return brokenRead(g, m, 'Broken', 'Hit Gatecrasher');
      if (op) {
        const r = now('Shell down', 'Hit Gatecrasher');
        r.at = offscreen(g, m);
        if (lesson?.clean) { r.ic = 'check'; r.word = 'Clean hit'; r.answer = '+25% damage'; }
        return r;
      }
      // Losing the third socket does not cancel an airborne pounce.
      if (m.state === 'active' && m.atk?.type === 'leap')
        return say('rage', 'Pounce', 'leap', 'Leave the ring');
    }
    // Sir Nibbles can crash a joust while the brood still powers its shield.
    if (op && !mech.shielded) return now(mech.kind === 'plumb' ? 'Line cut' : T('glass') ? 'Dazed' : T('joust') ? 'Unhorsed' : T('forks') ? 'Overreached' : mech.flyer ? 'Grounded' : 'Open');
    if (m.atk?.id === 'joust' && (m.state === 'windup' || m.state === 'active')) return say('rage', 'Joust', 'target', 'Dodge beside a wall');
    if (mech.kind === 'plate' && !mech.plated && !heat) return say('weak', 'Plate cracked', 'target', NOW);
    // then what it has turned up
    const dl = T<Deadline>('deadline'), gr = T<Grudge>('grudge');
    if (dl?.overtime) return say('rage', 'Overtime', 'bolt', 'Break it to end the overtime');
    if (gr && gr.stacks > 0) return say('rage', 'Grudge', 'skull', ANSWER.grudge, undefined, Math.min(3, gr.stacks));
    // then what is turning hits
    if (mech.shielded) {
      const live = m.mobs.countSummons(m);
      // The three sockets are the kills still needed, not the size of
      // the brood. A single surviving larva cannot power the shell.
      const word = lesson?.resistedTap ? 'Taps resisted' : lesson?.shieldHit ? '80% blocked' : live + ' larvae';
      const r = say('shield', word, 'shield', '', undefined, m.pose.broodPacked ? undefined : live - 1);
      r.answer = broodAnswer(g, m, r);
      return r;
    }
    if (mech.kind === 'brood') {
      if (m.atk?.id === 'unpack' && m.pose.broodPacked)
        return say('timer', 'Hatching', 'target', 'Clear 3 larvae');
      if (m.pose.broodPacked === 0) {
        const r = say('note', 'Shell down', 'target', m.elite ? 'Hit ' + m.elite.name : NOW);
        r.at = offscreen(g, m);
        return r;
      }
      return say('note', 'Shell', 'shield', '2 larvae power it');
    }
    if (mech.plated) return say('shield', 'Plated', 'shield', ANSWER.plate);
    if (grd?.guarding) return say('shield', 'Guarding', 'shield', ANSWER.guard);
    const link = T<Link>('link');
    if (link) {
      if (link.linked) return say('shield', 'Linked', 'shield', ANSWER.link);
      if (!link.scanned) return say('note', '', '', 'Riveters power its shield');
      return now('Shield down', 'Hit Volt');
    }
    if (T<Glass>('glass')?.cloaked) return say('shield', 'Glass', 'shield', ANSWER.glass);
    // then what is counting
    if (dl && dl.clock > 0.02) {
      // the last ten seconds are counted out
      const left = (1 - dl.clock) * Deadline.LEN / Math.max(0.2, m.run.trick);
      return { ...say('timer', 'Deadline', 'bolt', ANSWER.deadline, dl.clock), secs: left <= 10 ? Math.ceil(left) : undefined };
    }
    // the tracking laser: the lock fills, then the beam burns down
    if (mech.kind === 'plumb' && m.atk?.id === 'plumbline' && (m.state === 'windup' || m.state === 'active')) {
      const lock = m.state === 'windup', len = Math.max(0.1, lock ? m.atk.windup : m.atk.active), k = Math.min(1, Math.max(0, m.stT / len));
      return lock ? say('timer', 'Laser lock', 'target', 'Get behind cover', k) : { ...say('rage', 'Laser', 'bolt', 'Break the line of sight, or cut it', 1 - k), secs: Math.ceil((1 - k) * len) };
    }
    const fuse = T<Fuse>('fuse'), cl = T<Cling>('cling');
    if (fuse && fuse.fuse > 0.02) return say('timer', 'Fuse', 'burn', ANSWER.fuse, fuse.fuse);
    if (cl && cl.charge >= 0) return say('timer', 'Tethered', 'shock', ANSWER.cling, cl.charge);
    if (heat && heat.heat > 0.02) return say('timer', 'Heat', 'burn', ANSWER.overheat, heat.heat);
    if (enc?.playing) return say('timer', 'Encore', 'burst', ANSWER.encore);
    if (mech.kind === 'bulwark') return say('shield', 'Front shield', 'shield');
    if (ans) note = say('note', '', '');
  }
  // a boss's own script: the Warden's question, a shield over it, a window when it takes more
  if (m.isBoss) {
    // the Warden's final question: how many lamps are answered, how long is left, and where the next one is when it
    // is out of view (the hall marks it too: the lamp asked next pulses hardest). The order itself is not written down.
    const exam = (g as unknown as { vault?: { exam?: WardenExam } }).vault?.exam;
    if (exam && m.alive) {
      if (exam.showing) return { kind: 'timer', word: 'Question', ic: 'eye', pips: 0, answer: 'Watch the lamps: remember the order' };
      if (exam.left > 0) return { kind: 'timer', word: 'Question', ic: 'target', secs: Math.ceil(exam.left), frac: exam.left / 14, pips: exam.got, at: exam.next?.top, answer: 'Strike the lamps in order' };
      if (g.time - exam.missedAt < 2.5) return { kind: 'rage', word: 'Wrong', ic: 'close', pips: 0, shake: true, answer: 'The question comes again' };
    }
    // the Titan's planted fist: a target of its own for as long as it stays down
    const fist = m.kind === 'titan' ? (g as unknown as { arena?: { fistLeft?: number } }).arena?.fistLeft ?? 0 : 0;
    if (fist > 0) return { kind: 'weak', word: 'Fist planted', ic: 'target', secs: Math.ceil(fist), frac: fist / 2.6, answer: 'Strike the glowing fist' };
    if (m.kind === 'titan' && m.alive && !m.invuln) { const read = g.hooks.reliefRead?.(); if (read) return read; }
    if (m.alive && (m.invuln || m.dmgTakenMul <= 0.5) && m.state !== 'spawn') return { kind: 'shield', word: 'Shielded', ic: 'shield', answer: '' };
    if (m.alive && m.dmgTakenMul >= 1.3) return { kind: 'weak', word: 'Exposed', ic: 'target', answer: NOW };
  }
  return note;
}

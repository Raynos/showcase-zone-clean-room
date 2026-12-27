import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { ELITES, MECH_ATTACKS } from '../src/data/enemies';
import type { Game } from '../src/game';
import { SP } from '../src/gfx/vfx/atlas';
import type { HitInfo } from '../src/systems/combat';
import { makeMech } from '../src/systems/mechanics';
import { broodTarget, GateLesson } from '../src/systems/mechanics/gateLesson';
import type { Mob } from '../src/systems/mobs';
import { readMech } from '../src/ui/mechRead';

const dt = 1/30;
function machine(z: number) {
  return {
    pos: new Vector3(0, 0, z), alive: true, targetable: true, aggro: true,
    radius: .6, height: 1, state: 'chase', stT: 0, hurtT: 99, breakImmune: 0,
    rig: { root: { visible: true } }, pose: { broodPacked: 0 },
    center(out: Vector3) { return out.set(0, .55, z); },
  } as Mob;
}

function fight(id: 'gatecrasher' | 'big_pallet') {
  const camera = new PerspectiveCamera(65, 568/280, .1, 100);
  camera.position.set(0, 1.2, 0);
  camera.updateMatrixWorld();
  const m = machine(-4), elite = ELITES.find(e => e.id === id)!;
  const list = [m], marks: number[] = [];
  const g = {
    camera, cameraRig: {}, simTime: 1, hud: { touchUi: true, canTeach: () => true },
    player: { pos: new Vector3(), grounded: true, pose: {}, controllable: true },
    input: { pressed: () => false, down: () => false },
    fx: { thick: (_p: Vector3, n: number) => n * .01, camR: new Vector3(1,0,0), strobe: 1,
      spot: (_p: Vector3, o: { sprite: number }) => marks.push(o.sprite) },
    combat: { stance: 'melee', kind: 'sword', skillSlots: [], inBroodRange: () => true,
      canAnswer: () => false, lastHurt: {}, counterFraction: .72 },
  } as unknown as Game;
  Object.assign(m, { elite, mobs: { game: g, list, countSummons: (owner: Mob) =>
    list.filter(x => x.summoner === owner && x.alive).length } });
  m.mech = makeMech(m, { elite, level: elite.level, x: 0, z: -4 })!;
  const lesson = m.mech.trick<GateLesson>('gateLesson')!;
  assert.ok(lesson);
  const read = () => readMech(g, m)!;
  const frame = () => { marks.length = 0; g.simTime += dt; lesson.update(dt); };
  const add = (z: number) => {
    const child = machine(z);
    child.summoner = m;
    list.push(child);
    return child;
  };
  return { m, g, marks, lesson, read, frame, add };
}

test('the brackets and the arrow share one living socket without taking the reticle', () => {
  const { m, g, marks, read, frame, add } = fight('gatecrasher');
  const near = add(-2), far = add(-4), behind = add(2), spawning = add(-1);
  spawning.state = 'spawn';
  g.combat.target = far;
  assert.equal(broodTarget(g, m).visible, far);
  assert.equal(read().pips, 3);
  g.combat.target = m;
  assert.equal(broodTarget(g, m).visible, near);
  frame();
  assert.equal(marks.filter(s => s === SP.CHEVRON).length, 4, 'one outlined pair');
  near.alive = far.alive = false;
  frame();
  assert.equal(read().pips, 1);
  assert.deepEqual(read().at, behind.center(new Vector3()));
  assert.deepEqual(marks, []);
  behind.state = 'spawn';
  assert.equal(read().action, undefined);
  assert.equal(read().at, undefined);
  assert.equal(g.combat.target, m);
});

test('a light glance, shield hit, charge release and actual punish are separate beats', () => {
  const { m, g, read, frame, add, lesson, marks } = fight('gatecrasher');
  const first = add(-3), spare = add(-4);
  const light = { source: 'melee', move: 'light' } as HitInfo;
  assert.equal(m.mech!.larvaMul(light), .15);
  assert.equal(m.mech!.takenMul(light), .2);
  lesson.onHit(light);
  assert.equal(read().word, '80% blocked');
  first.hurtT = dt;
  g.player.action = 'sword1';
  frame();
  assert.equal(read().word, 'Taps resisted');
  assert.equal(read().action, 'attack');
  g.player.pose.charge = .5;
  g.input.down = () => true;
  assert.match(read().answer, /Release/);
  assert.equal(read().action, undefined);
  first.alive = false;
  Object.assign(m, { state: 'active', atk: { type: 'leap' } });
  assert.equal(read().word, 'Pounce');
  Object.assign(m, { state: 'stun', stunTaken: 1.25, stT: -1.8, atk: null });
  assert.equal(readMech(g, spare)?.answer, 'Hit Gatecrasher');
  assert.equal(read().frac, 1);
  m.stT += .6;
  lesson.onHit(light);
  frame();
  assert.equal(read().word, 'Clean hit');
  assert.ok(Math.abs(read().frac! - .75) < .001);
  assert.ok(marks.includes(SP.RING2));
  g.fx.calm = true; frame();
  assert.ok(!marks.includes(SP.RING2));
  g.hideHud = true; frame();
  assert.deepEqual(marks, []);
});

function skid() {
  const f = fight('big_pallet'), { m, g, read } = f;
  m.atk = MECH_ATTACKS.ram![0];
  m.state = 'recover';
  m.mech!.onActive(m.atk);
  g.combat.canAnswer = () => true;
  assert.equal(read().frac, .72);
  assert.equal(read().word, 'Skidding');
  g.combat.canAnswer = () => false;
  return f;
}

test('counter input is not contact, and an expired skid is not a missed shot', () => {
  const expired = skid();
  expired.frame();
  assert.equal(expired.read().word, 'Skid ended');
  const { g, read, frame, lesson } = skid();
  g.combat.stance = 'shooter';
  g.input.pressed = key => key === 'fire2';
  frame();
  assert.equal(read().word, 'Counter');
  lesson.onHit({ crit: true, source: 'bolt', poise: 3 } as HitInfo);
  assert.equal(lesson.clean, false);
  g.simTime += .5;
  assert.equal(read().answer, 'Aim before firing');
});

test('a reply confirms on the actual hit, then the break clock drains without refreshing', () => {
  const { m, g, read, frame, lesson } = skid();
  g.input.pressed = key => key === 'attack';
  frame();
  assert.notEqual(read().answer, 'Counter landed');
  lesson.onHit({ source: 'melee', move: 'counter', forced: true, poise: 3 } as HitInfo);
  Object.assign(m, { broken: true, atk: null, state: 'broken', breakLeft: 3.5 });
  assert.equal(read().answer, 'Counter landed');
  assert.equal(read().frac, 1);
  g.simTime += 1;
  Object.assign(m, { stT: 1, breakLeft: 2.5 });
  assert.equal(read().answer, 'Strike now');
  assert.equal(read().frac, 2.5 / 3.5);
});

test('break immunity still allows a counter hit without promising a break', () => {
  const { m, g, read, lesson } = skid();
  m.breakImmune = 5;
  g.combat.canAnswer = () => true;
  assert.doesNotMatch(read().answer, /break/i);
  g.combat.canAnswer = () => false;
  lesson.onHit({ source: 'bolt', forced: true, poise: 3 } as HitInfo);
  assert.equal(read().word, 'Counter hit');
  assert.equal(read().answer, 'Break on cooldown');
  g.simTime += 1;
  assert.equal(read().word, 'Break locked');
});

test('roll cue respects a committed lane, vertical clearance and cooldown', () => {
  const { g, m, read } = fight('big_pallet');
  Object.assign(m, { state: 'active', atk: MECH_ATTACKS.ram![0], forkArrival: .401 });
  assert.equal(read().action, undefined);
  Object.assign(m, { forkArrival: .4 });
  assert.equal(read().action, 'dodge');
  g.player.rollCd = .3;
  assert.equal(read().action, undefined);
  g.player.rollCd = 0;
  g.player.pos.y = 3;
  assert.equal(read().action, undefined);
});

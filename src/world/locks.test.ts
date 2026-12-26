// node --test --import tsx src/world/locks.test.ts
// Use the same world, colliders and travel stub as tests/built-world.test.ts.
// Keep the Node-only Vite harness outside the browser TypeScript project.
import type { Game } from '../game';
import type { Locks } from './locks';

const harness = '../../tests/built-world.ts';
const { buildGame, close } = await import(harness);
function check(condition: boolean, what: string) {
  if (!condition) throw new Error(what);
}

async function checkDock() {
  const { game, stamp }: { game: Game & { locks: Locks }; stamp: string } = await buildGame();
  const locks = game.locks, state = game.state;
  game.travel = async o => {
    game.mobs.clear();
    game.interior = o.interior;
    game.mobs.outdoor = !o.interior;
    game.player.teleport(o.x, o.y + 0.15, o.z, o.yaw);
    o.onArrive?.();
  };
  const tick = (frames = 1) => {
    for (let i = 0; i < frames; i++) locks.update(1 / 60, 1 / 60);
  };
  const stand = (z: number) => game.player.teleport(98, -56.5, z, 0);
  const stage = (expected: string) => check(locks.stage === expected, 'Expected ' + expected + ', got ' + locks.stage);
  const use = (name: string) => {
    const item = game.interact.list.find(i => i.id === 'dl_' + name)!;
    check(!!item.enabled?.(), name + ' disabled');
    item.onUse();
  };
  const quay = () => game.player.placeUnchecked(66, -55.98, 119);
  const hint = (label: string) => check(locks['guideTarget']()?.label === label, 'Expected hint ' + label);
  locks.enter();
  const pl = game.player;
  const walk = (dx: number, dz: number, frames: number) => {
    const d = pl.pos.clone().set(dx, -0.02, dz);
    for (let i = 0; i < frames; i++) {
      pl.grounded = pl.moveBy(d);
      game.physics.step(1 / 60);
    }
  };
  pl.placeUnchecked(62, -59.97, 115.4);
  walk(-0.08, 0, 40);
  check(pl.pos.x > 61.2 && pl.pos.x < 61.6, 'Walked beneath quay stairs ' + pl.pos.toArray());
  pl.placeUnchecked(59, -59.97, 107);
  walk(0, 0.08, 160);
  check(pl.pos.z > 116 && Math.abs(pl.pos.y + 56) < 0.08, 'Cannot climb to high quay ' + pl.pos.toArray());
  walk(0, -0.08, 180);
  check(pl.pos.z < 108 && Math.abs(pl.pos.y + 60) < 0.08, 'Cannot descend to low quay ' + pl.pos.toArray());
  quay();
  use('lowGate'); use('haulIn');
  hint('Lower paddles');
  use('upGate'); use('lowPad'); use('upPad');
  tick(450);
  locks.leave(); locks.enter(); quay();
  hint('Close upper gate');
  use('upGate'); hint('Shut upper paddles'); use('upPad');
  tick(450);
  hint('Lower gate'); use('lowGate'); use('haulIn');
  tick(120);
  locks.leave(); locks.enter(); quay();
  hint('Capstan');
  use('haulIn'); tick(430);
  hint('Close lower gate'); use('lowGate');
  use('haulOut'); use('upPad');
  locks.leave(); locks.enter(); quay();
  hint('Shut lower paddles'); use('lowPad'); tick(450);
  hint('Upper gate'); use('upGate'); hint('Capstan');
  use('haulOut'); tick(430);
  stage('bilge');
  locks.leave(); locks.enter();
  stage('bilge');
  check(game.player.pos.x > 78, 'Solved lock should resume across the canal');
  locks.leave();
  state.setFlag('dl_stage', 2);
  locks.enter();
  tick(200);
  stage('dockWait');
  check(!state.flag('dl_sluice'), 'A checkpoint load tripped the sluice');

  const raised = locks['sluice']['leaf'].position.y;
  stand(174);
  tick(70);
  check(locks['sluice']['leaf'].position.y < raised, 'Sluice failed to move');
  stage('dockWait');
  check(!state.flag('dl_sluice'), 'Midair shutter recorded as seated');
  locks.leave();
  locks.enter();
  tick();
  stage('dockWait');
  stand(174);
  tick(145);
  check(raised - locks['sluice']['leaf'].position.y > 6, 'Sluice did not reach the water');
  check(!!state.flag('dl_sluice'), 'Shutter did not seat before the breach');
  stage('dockWait');
  stand(168);
  tick(60);
  stage('dockWait');
  stand(174);
  tick();
  stage('boss');

  const dive = () => {
    tick(60);
    locks['startDive']();
    tick(130);
    const ring = locks['landingRing']!;
    check(ring?.hold && ring.dur === 2, 'aim and flight share one warning');
    check(game.hooks.activeLocksBoss?.() === locks['boss'] && !locks['boss']?.aggro, 'submerged boss lost its health bar');
    return ring;
  };
  const first = dive();
  tick(96);
  check(locks['mode'] === 'breach' && first.hold, 'mark disappeared in flight');
  tick(20);
  check(!first.hold && !locks['landingRing'], 'mark stuck after impact');
  const interrupted = dive();
  game.combat.checkpoint!.onRespawn?.();
  check(!interrupted.hold && !game.hooks.activeLocksBoss?.(), 'respawn left an active breach');
  stand(164.4);
  tick();
  stage('dockWait');
  stand(174);
  tick();
  stage('boss');
  const exiting = dive();
  locks.leave();
  check(!exiting.hold && !game.hooks.activeLocksBoss?.(), 'exit left an active breach');
  locks.enter();
  stand(174);
  tick();
  stage('boss');

  // A legacy clear has no sluice flag. It must retain its chest and working lift.
  locks.leave();
  state.setFlag('dl_stage', 3);
  state.setFlag('dl_clear');
  state.setFlag('dl_sluice', 0);
  locks.enter();
  stand(174);
  tick(240);
  stage('done');
  check(locks['chest'].visible && locks['exitLift'].open === 1, 'Legacy clear lost chest or lift');
  check(game.worldStampNow() === stamp, 'Sluice changed fixed collision');
  locks.leave();
  check(game.interior === null, 'Could not return to the docks');
}

try { await checkDock(); } finally { await close(); }

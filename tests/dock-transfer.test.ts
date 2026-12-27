import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { Vector3 } from 'three';
import type { Game } from '../src/game';
import { CAST_MARK, DRIVE_MARK, SAVE_HOB, WEDGE_HOME } from '../src/data/rescue';
import { close, load } from './built-world';

after(close);
const { DockTransfer } = await load<typeof import('../src/systems/dock-transfer')>('/src/systems/dock-transfer.ts');

// The built-world test covers the prompts, geometry and first rescue.
// Exercise interruptions between simulation ticks with the same flag order.
function dock() {
  const flags = new Set<string>(), receipts: string[] = [];
  const noop = () => {};
  const player = {
    pos: new Vector3(CAST_MARK.x, 0, CAST_MARK.z), rolling: false, downT: -1,
    action: null as string | null, faceYaw: null as number | null,
  };
  const g = {
    state: { flag: (id: string) => +flags.has(id), events: { on: noop }, d: { quests: {} } },
    terrain: { h: () => 0 }, cameraRig: { shake: noop }, panels: { isOpen: false },
    fx: { emit: noop }, combat: { busy: false }, input: { moveX: 0, moveY: 0 },
    travelling: false, player, haptic: noop, sfx: noop,
  };
  const load = () => new DockTransfer(g as unknown as Game);
  const action = load();
  const start = (id: 'shift_hob' | 'shift_wedge') => {
    flags.add(id);
    action.start(id, () => receipts.push(id));
  };
  return { action, g, player, receipts, load, start };
}

test('a dodge or attack releases the rope to the cleat without rushing Hob ashore', () => {
  for (const interruption of ['roll','fight','run']) {
    const { action, g, player, receipts, start } = dock();
    start('shift_hob');
    action.update(.8);
    assert.equal(player.action,'castLine');
    if (interruption === 'roll') player.rolling = true;
    if (interruption === 'fight') g.combat.busy = true;
    if (interruption === 'run') g.input.moveY = 1;
    action.update(.15);
    assert.equal(player.action,null);
    assert.equal(player.faceYaw,null);
    assert.equal(action.rescuing,true);
    player.rolling = g.combat.busy = false;
    g.input.moveY = 0;
    player.action = 'slash';
    action.update(SAVE_HOB.clear - 1);
    assert.equal(player.action,'slash');
    assert.equal(action.rescuing,true);
    assert.deepEqual(receipts,[]);
    action.update(.07);
    action.update(1);
    assert.equal(action.rescuing,false);
    assert.deepEqual(receipts,['shift_hob']);
  }
});

test('a map pauses the cast, a departure settles it, and returning leaves a separate key', () => {
  const { action, g, player, receipts, load, start } = dock();
  start('shift_hob');
  action.update(.55);
  g.panels.isOpen = true;
  action.update(20);
  assert.equal(action.rescuing,true);
  g.travelling = true;
  action.update(.01);
  assert.equal(action.rescuing,false);
  assert.equal(player.action,null);
  assert.deepEqual(receipts,['shift_hob']);
  assert.equal(load().wedgeX,WEDGE_HOME);
  g.panels.isOpen = g.travelling = false;
  player.pos.set(DRIVE_MARK.x,0,DRIVE_MARK.z);
  start('shift_wedge');
  action.update(.4);
  assert.equal(action.stroke,.43);
  assert.equal(load().stroke,1, 'reloading a paid drive cannot leave the bridge loose');
  player.pos.set(76,0,101);
  action.update(.01);
  assert.equal(action.driving,false);
  assert.equal(player.action,null);
  assert.equal(action.stroke,1);
  assert.equal(action.pitch,-.326);
  player.pos.set(DRIVE_MARK.x,0,DRIVE_MARK.z);
  action.update(3);
  assert.deepEqual(receipts,['shift_hob','shift_wedge']);
});

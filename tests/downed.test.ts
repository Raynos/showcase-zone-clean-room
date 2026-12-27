import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { close, load } from './built-world';

after(close);

/** Exercise the real shortcuts and choice callbacks without a renderer. */
async function fixture() {
  const { Panels } = await load<typeof import('../src/ui/panels')>('/src/ui/panels.ts');
  const player = { dead: false };
  const keys = new Set<string>();
  const flags = new Set<string>();
  const modal = {
    classList: { add: (s: string) => flags.add(s), remove: (s: string) => flags.delete(s), contains: (s: string) => flags.has(s) },
    onpointerdown: null as ((e: unknown) => void) | null,
    onpointermove: null as ((e: unknown) => void) | null,
    onpointercancel: null as ((e: unknown) => void) | null,
    onpointerup: null as ((e: unknown) => void) | null,
  };
  const game = {
    player, hooks: {}, hud: {}, paused: false, input: { uiCapture: false, exitPointerLock() {}, consume: (k: string) => keys.delete(k) },
    sfx: (sound: string) => assert.notEqual(sound, 'ui_open', 'opened a sheet while down'),
  };
  const panels: InstanceType<typeof Panels> = Object.assign(Object.create(Panels.prototype), {
    game, modal, titleOpen: false, current: null, stack: [], pipT: 1, root: { classList: { add() {}, remove() {} } },
    specs: { menu: {}, map: {}, quests: {}, bag: {}, tally: {}, char: {}, talk: {} },
  });
  return { panels, modal, keys, player, game };
}

test('a knockdown consumes panel shortcuts without interrupting respawn or queuing a sheet', async () => {
  const { game, player, panels, keys } = await fixture();
  player.dead = true;
  for (const shortcut of ['menu', 'bag', 'map', 'quests', 'tally', 'char']) keys.add(shortcut);
  panels.update(1/60);
  panels.talk('quest1');
  assert.equal(keys.size, 0);
  assert.equal(panels.isOpen, false);
  assert.equal(game.paused, false);
  player.dead = false;
  panels.update(1/60);
  assert.equal(panels.isOpen, false);
  let opened = '';
  panels.open = id => { opened = id; };
  keys.add('menu');
  panels.update(1/60);
  assert.equal(opened, 'menu');
});

test('defeat dismisses an unpaused world choice and releases it for the next encounter', async () => {
  const { player, panels, modal } = await fixture();
  const before = panels.confirm('Collect?');
  assert.equal(panels.modalOpen, true);
  player.dead = true;
  panels.close(true);
  assert.equal(panels.modalOpen, false);
  assert.equal(modal.onpointerup, null);
  assert.equal(await before, false);
  const during = panels.confirm('Collect?');
  assert.equal(panels.modalOpen, false);
  assert.equal(await during, false);
  player.dead = false;
  const after = panels.confirm('Collect?');
  assert.equal(panels.modalOpen, true);
  const button = { dataset: { m: '1' } };
  const tap = { pointerId: 4, clientX: 20, clientY: 30, target: { closest: () => button } };
  modal.onpointerdown?.(tap);
  modal.onpointerup?.(tap);
  assert.equal(await after, true);
  assert.equal(panels.modalOpen, false);
});

test('a modal ignores a carried release, another finger and a drag across the choices', async () => {
  const { game, panels, modal } = await fixture();
  const question = panels.confirm('Rest until dusk?');
  const yes = { dataset: { m: '1' } }, no = { dataset: { m: '0' } };
  const tap = { pointerId: -7, clientX: 20, clientY: 30, target: { closest: () => yes } };
  modal.onpointerup?.(tap);
  assert.ok(panels.modalOpen, 'the finger that opened the question cannot answer it');
  assert.ok(game.input.uiCapture);
  modal.onpointerdown?.(tap);
  modal.onpointerup?.({ ...tap, pointerId: -8 });
  modal.onpointermove?.({ ...tap, clientY: 52 });
  modal.onpointerup?.(tap);
  modal.onpointerdown?.(tap);
  modal.onpointerup?.({ ...tap, target: { closest: () => no } });
  modal.onpointerdown?.(tap);
  modal.onpointercancel?.(tap);
  modal.onpointerup?.(tap);
  assert.ok(panels.modalOpen);
  modal.onpointerdown?.(tap);
  modal.onpointerup?.(tap);
  assert.equal(await question, true);
  assert.equal(game.input.uiCapture, false);
  assert.equal(modal.onpointerdown, null);
  assert.equal(modal.onpointerup, null);
});

test('collecting a posted row returns only its key and preserves the parent menu capture', async () => {
  const { game, panels, modal } = await fixture();
  game.input.uiCapture = true;
  panels.current = 'board';
  const result = panels.pickRow('Work');
  const button = { dataset: { m: '2:kind' } };
  const tap = { pointerId: 2, clientX: 9, clientY: 7, target: { closest: () => button } };
  modal.onpointerdown?.(tap);
  modal.onpointerup?.(tap);
  assert.equal(await result, '2:kind');
  assert.ok(game.input.uiCapture);
});

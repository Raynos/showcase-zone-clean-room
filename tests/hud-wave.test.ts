import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { close, load } from './built-world';

after(close);

// Shift Lead Cinder, wave three, 402 × 714. The icon takes the space
// that let the vent warning fit on one line. Measured in CSS pixels.
async function wave() {
  const { Hud } = await load<typeof import('../src/ui/hud')>('/src/ui/hud.ts');
  const box = () => {
    const flags = new Set<string>();
    return {
      style: {}, innerHTML: '', classList: {
        contains: (key: string) => flags.has(key),
        toggle(key: string, on: boolean) { if (on) flags.add(key); else flags.delete(key); },
      },
    };
  };
  let bottom = 174, measures = 0;
  const frame = { ...box(), getBoundingClientRect() { measures++; return { bottom }; } };
  const timer = { ...box(), offsetTop: 166, children: [box()] };
  timer.children[0].classList.toggle('on', true);
  const hud = Object.assign(Object.create(Hud.prototype), {
    game: { state: { d: { level: 16, quests: {} } } },
    layout: { form: 'portrait' }, notices: { el: { offsetHeight: 0 }, lit: false },
    slots: { timer, tracker: box(), banner: { ...box(), offsetTop: 122 }, log: box() },
    tframe: frame, tStg: box(), tFx: box(), boss: box(), bStg: box(), bFx: box(),
    tStateSig: '', timerY: 0, laneT: 0, laneY: 0, laneHold: 0,
  });
  const top = () => timer.offsetTop + hud.timerY;
  Object.assign(timer.children[0], {
    getBoundingClientRect() { return { top: top(), bottom: top() + 15, height: 15 }; },
  });
  const tick = () => hud.laneStep(1 / 60);
  const state = (stagger: number, effects: string[] = [], broken = false) =>
    hud.setTargetState({ stagger, effects, broken });
  return {
    tick, state, top, measures: () => measures,
    target() { frame.classList.toggle('on', true); },
    wrap(y: number) { bottom = y; },
  };
}

test('a new target moves an existing wave count before the first paint', async () => {
  const view = await wave();
  view.tick();
  assert.equal(view.top(), 166);
  view.target();
  view.tick();
  assert.equal(view.top(), 177);
});

test('a wrapped vent warning clears the wave count immediately, even on consecutive frames', async () => {
  const view = await wave();
  view.target();
  view.state(.3);
  view.tick();
  assert.equal(view.top(), 177);
  view.wrap(184.13);
  view.state(.3, ['shock']);
  view.tick();
  assert.equal(view.top(), 187);
  view.wrap(197.69);
  view.state(.4, ['shock', 'burn', 'jam']);
  view.tick();
  assert.equal(view.top(), 201);
});

test('ordinary stagger changes keep the measurement cadence', async () => {
  const view = await wave();
  view.target();
  for (let i = 1; i <= 6; i++) {
    view.state(i / 10, ['shock']);
    view.tick();
  }
  assert.equal(view.measures(), 1);
});

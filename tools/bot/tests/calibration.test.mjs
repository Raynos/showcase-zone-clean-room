import assert from 'node:assert/strict';
import test from 'node:test';

// Use the same load order as the browser. Part 60 defines start after part 42.
const game = { state: { d: { level: 13 } }, quests: { progress: () => [0] } };
const bot = { G: () => game, NPCS: [], rep: {}, needLevel: () => 0, bestOwned: () => 'twin_driver',
  rest() {}, afterFight() {}, note() {}, now: () => 0, rangedKinds: ['drone'] };
globalThis.window = { game, __pb: bot };
await import('../42-field.js');
await import('../60-main.js');

const quest = { id: 'b5_calib', name: 'Calibration', band: 5, objectives: [{ n: 2, text: 'Drum, then eye' }],
  steps: [{ t: 'weak', kind: 'riveter', order: ['DRUM', 'EYE'] }] };
const target = { kind: 'riveter', alive: true };
bot.mobs = () => [target];
function strikeTarget(mob, mult, options) {
  assert.equal(this, game.combat);
  return { mob, mult, options };
}

test('Calibration follows the hit on the selected riveter and forgets a spoiled sequence', async () => {
  game.combat = { strikeTarget };
  bot.fight = ({ until }) => {
    const check = expected => {
      assert.equal(until(), false);
      assert.equal(bot.wantZone.m, target);
      assert.equal(bot.wantZone.zone, expected);
    };
    check('DRUM');
    game.combat.strikeTarget({ ...target }, 1, { weak: 'DRUM' });
    check('DRUM');
    const hit = { weak: 'DRUM', shot: true };
    assert.deepEqual(game.combat.strikeTarget(target, 2, hit), { mob: target, mult: 2, options: hit });
    check('EYE');
    game.combat.strikeTarget(target, 1, {});
    check('EYE');
    game.combat.strikeTarget(target, 2, hit);
    check('DRUM');
  };
  await bot.jobFor(quest).run();
  assert.equal(game.combat.strikeTarget, strikeTarget);
  assert.equal(bot.wantZone, null);
});

test('an interrupted Calibration attempt leaves combat and the next attempt clean', async () => {
  game.combat = { strikeTarget };
  bot.fight = ({ until }) => {
    until();
    assert.equal(bot.wantZone.zone, 'DRUM');
    game.combat.strikeTarget(target, 1, { weak: 'DRUM' });
    until();
    assert.equal(bot.wantZone.zone, 'EYE');
    throw Error('test interruption');
  };
  for (let i = 0; i < 2; i++) {
    await assert.rejects(bot.jobFor(quest).run(), /test interruption/);
    assert.equal(game.combat.strikeTarget, strikeTarget);
    assert.deepEqual(bot.rangedKinds, ['drone']);
    assert.equal(bot.wantZone, null);
  }
});

test('Plumb Line Prime uses saved objective progress without observing strikes', async () => {
  const prime = { kind: 'drone', alive: true };
  game.combat = { strikeTarget };
  game.mobs = { elites: [{ def: { id: 'plumb_prime' }, mob: prime }] };
  let progress = 1;
  game.quests.progress = () => [progress];
  const q = { ...quest, id: 'b3_level', steps: [
    { t: 'weak', elite: 'plumb_prime', order: ['LENS', 'BUBBLE'] },
  ] };
  bot.fight = ({ until }) => {
    assert.equal(game.combat.strikeTarget, strikeTarget);
    assert.equal(until(), false);
    assert.equal(bot.wantZone.zone, 'BUBBLE');
    progress = 0;
    assert.equal(until(), false);
    assert.equal(bot.wantZone.zone, 'LENS');
    progress = 2;
    prime.alive = false;
    assert.equal(until(), true);
  };
  await bot.jobFor(q).run();
  assert.equal(bot.rep.fieldSteps['b3_level:weak'], 1);
  assert.equal(game.combat.strikeTarget, strikeTarget);
});

test('after an early kill, leave the empty post using the field guide before looking for Prime', async () => {
  const q = { ...quest, id: 'b3_level', steps: [{ t: 'weak', elite: 'plumb_prime', order: ['LENS', 'BUBBLE'] }] };
  const slot = { def: { id: 'plumb_prime', x: 185, z: 93 }, mob: null };
  const wait = { x: 178.04, z: 113.87, r: 3 };
  const prime = { kind: 'drone', alive: true };
  game.mobs = { elites: [slot] };
  game.field = { runner: { live: new Map([['b3_level:0', { ctl: { target: () => wait } }]]) } };
  game.quests.progress = () => [0];
  game.state.d.settings = {};
  game.input = { isTouch: true };
  game.combat = { strikeTarget, shooter: { ads: true } };
  let dropped = false, fought = false;
  bot.tapBtn = btn => { assert.equal(btn, 'aim'); dropped = true; };
  bot.goTo = (x, z, options) => {
    assert.deepEqual([x, z, options.r], [wait.x, wait.z, 3]);
    assert.equal(dropped, true);
    assert.ok(!options.until());
    slot.mob = prime;
    assert.ok(options.until());
  };
  bot.until = find => find();
  bot.fight = ({ focus, until }) => {
    assert.equal(focus, prime);
    assert.equal(until(), false);
    assert.equal(bot.wantZone.zone, 'LENS');
    fought = true;
  };
  await bot.jobFor(q).run();
  assert.equal(fought, true);
});

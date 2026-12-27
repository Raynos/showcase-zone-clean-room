import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { close, load } from './built-world';

after(close);

async function setup() {
  const { Grind } = await load<typeof import('../src/systems/grind')>('/src/systems/grind.ts');
  const { freshSave, parseSave } = await load<typeof import('../src/systems/state')>('/src/systems/state.ts');
  const d = freshSave();
  d.wtraits = { shop_blade: 'serrated' };
  const game = {
    started: true, interior: '', bossMob: null as object | null, mobs: { inCombat: 0 },
    hud: { visible: true, inFight: false, toast() {} }, player: { dead: false },
    cameraRig: {}, hooks: {}, panels: { isOpen: false, modalOpen: false },
    state: { d, touch() {}, save() {}, addScrip(n: number) { this.d.scrip += n; }, events: { emit() {} } }, sfx() {},
  };
  const classes = new Set<string>();
  const chip = {
    inert: true, innerHTML: '',
    classList: {
      contains: (k: string) => classes.has(k), add: (k: string) => classes.add(k),
      remove: (...keys: string[]) => keys.forEach(k => classes.delete(k)),
      toggle: (k: string, on: boolean) => on ? classes.add(k) : classes.delete(k),
    },
  };
  const grind = Object.assign(Object.create(Grind.prototype), { game, tuneEl: chip, tuneSig: '', tuneSeconds: 0 });
  const step = () => grind.drawTune();
  const offer = (t = 'executioner') => grind.offerTrait('shop_blade', t, 'a cargo drop');
  return { game, d, classes, chip, grind, step, offer, parseSave };
}

test('an offer never covers the Titan pylon instruction, even when mob aggro hits zero', async () => {
  const { game, d, classes, chip, grind, step, offer } = await setup();
  offer();
  game.interior = 'arena';
  step();
  assert.equal(classes.has('on'), false);
  assert.equal(grind.tuneSeconds, 12);
  game.interior = '';
  step();
  assert.equal(chip.inert, false);
  assert.match(chip.innerHTML, /Executioner/);
  classes.add('open');
  for (const [object, key] of [[game,'bossMob'], [game.hud,'inFight'], [game.panels,'modalOpen'], [game.panels,'isOpen']] as const) {
    Object.assign(object, { [key]: true });
    step();
    assert.ok(chip.inert && !classes.has('open') && !classes.has('on'));
    Object.assign(object, { [key]: false });
    step();
    assert.ok(classes.has('on') && !classes.has('open'));
  }
  grind.chooseTune(true);
  assert.ok(chip.inert && !classes.has('on'));
  assert.equal(d.wtraits?.shop_blade, 'executioner');
  assert.equal(d.grind!.tunes.length, 0);
});

test('a fourth distinct tuning keeps the first offer through reload and a duplicate waits for the choice', async () => {
  const { game, d, offer, parseSave, grind, step, chip } = await setup();
  const wanted = ['ember_core', 'gummed', 'executioner', 'scavenger'];
  const purse = d.scrip;
  wanted.forEach(offer);
  offer('gummed');
  const loaded = parseSave(JSON.stringify(d))!;
  game.state.d = loaded;
  assert.deepEqual(loaded.grind!.tunes.map(o => o.trait), wanted);
  const price = 60 + 12 * d.level;
  assert.equal(loaded.scrip, purse);
  grind.chooseTune(false);
  assert.equal(loaded.scrip, purse + price);
  assert.equal(loaded.grind!.tunes[0].trait, 'gummed');
  assert.equal(loaded.wtraits?.shop_blade, 'serrated');
  step();
  assert.match(chip.innerHTML, /Gummed ×2/);
  const text = chip.innerHTML.replace(/<[^>]*>/g, '');
  assert.ok(text.includes('Fit one +' + price));
  assert.ok(text.includes('Sell all +' + 2 * price));
  grind.chooseTune(true);
  assert.equal(loaded.scrip, purse + 2 * price);
  assert.equal(loaded.wtraits?.shop_blade, 'gummed');
});

test('selling a stack after levelling uses the current quote and consumes it once', async () => {
  const { d, offer, grind, step, chip } = await setup();
  const purse = d.scrip;
  offer(); offer(); offer();
  step();
  d.level = 18;
  step();
  assert.ok(chip.innerHTML.replace(/<[^>]*>/g, '').includes('Sell all +828'));
  grind.chooseTune(false);
  grind.chooseTune(false);
  assert.equal(d.scrip, purse + 828);
  assert.equal(d.grind!.tunes.length, 0);
  assert.equal(d.wtraits?.shop_blade, 'serrated');
});

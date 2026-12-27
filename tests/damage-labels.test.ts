import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { close, load } from './built-world';

after(close);

// Exercise the exact HUD entry point, including its element pool. The real
// screen-space placement rules are tested separately in ui-readability.
function label() {
  const element = {
    className: '', textContent: '', dataset: {} as { hits?: string },
    classList: { add(name: string) { element.className += ' ' + name; } },
    removeAttribute(name: string) { if (name === 'data-hits') delete this.dataset.hits; },
    remove() {},
  };
  return element;
}

async function fixture() {
  const { Hud } = await load<typeof import('../src/ui/hud')>('/src/ui/hud.ts');
  const dmgs: { el: ReturnType<typeof label>; t: number; target?: object; x: number }[] = [];
  const dmgPool = Array.from({ length: 42 }, label);
  const view = Object.assign(Object.create(Hud.prototype), { dmgs, dmgPool, floatEl: { appendChild() {} } });
  const hit = (target: object | undefined, value: string, kind = '', x = 0) => {
    view.damage({ x, y: 1, z: 0 }, value, kind, undefined, target);
  };
  return { dmgs, dmgPool, hit };
}

test('rapid sword hits sum on one machine, even when another crosses the same point', async () => {
  const { dmgs, dmgPool, hit } = await fixture();
  const a = {}, b = {};
  hit(a, '19');
  const original = dmgs[0].el;
  dmgs[0].t = .31;
  hit(b, '21');
  hit(a, '18', '', 1);
  assert.deepEqual(dmgs.map(m => m.el.textContent), ['21', '37']);
  assert.equal(dmgs[0].target, b);
  assert.equal(dmgs[1].el, original);
  assert.equal(dmgs[1].x, 1);
  assert.equal(original.dataset.hits, '2');
  assert.match(original.className, /\btotal\b/);
  dmgPool.push(dmgs.pop()!.el);
  hit(undefined, 'REPAIR', 'heal');
  assert.equal(dmgs[1].el, original);
  assert.equal(original.dataset.hits, undefined);
  assert.doesNotMatch(original.className, /\btotal\b/);
});

test('the next opening, a new weapon and a seventh bolt all start fresh subtotals', async () => {
  const { dmgs, hit } = await fixture(), a = {};
  for (let i = 0; i < 7; ++i) hit(a, '8', 'shot');
  assert.equal(dmgs[0].el.dataset.hits, '6');
  dmgs[1].t = .5;
  hit(a, '11', 'shot');
  hit(a, '18');
  assert.deepEqual(dmgs.map(m => m.el.textContent), ['48', '8', '11', '18']);
});

test('critical, blocked, weak and finishing shots retain their own marks', async () => {
  const { dmgs, hit } = await fixture(), a = {};
  hit(a, '15', 'shot');
  hit(a, '24!', 'crit shot');
  hit(a, '16', 'shot');
  hit(a, '9', 'deflect');
  hit(a, '19', 'weak');
  hit(a, '8', 'kill');
  hit(undefined, '18', 'hurt');
  hit(undefined, '18', 'hurt');
  assert.deepEqual(dmgs.map(m => m.el.textContent), ['15', '24!', '16', '9', '19', '8', '18', '18']);
  assert.ok(dmgs.every(m => !m.el.dataset.hits));
});

test('a counter breaking a machine makes a single mark on the right enemy', async () => {
  const { hit, dmgs, dmgPool } = await fixture(), a = {}, b = {};
  hit(a, 'BROKEN', 'crit');
  const popup = dmgs[0].el;
  hit(b, '13');
  hit(a, '44!', 'crit riposte');
  assert.deepEqual(dmgs.map(d => d.el.textContent), ['13', '44!']);
  assert.equal(dmgs[1].el, popup);
  assert.match(popup.className, /\briposte\b/);
  assert.match(popup.className, /\bfracture\b/);
  assert.equal(dmgs[1].target, a);
  assert.equal(dmgPool.length, 40);
  dmgPool.push(dmgs.pop()!.el);
  hit({}, '13');
  assert.equal(dmgs.at(-1)?.el, popup);
  assert.doesNotMatch(popup.className, /riposte|fracture/);
});

test('a break remains distinct from numbers before or after the breaking hit', async () => {
  const { hit, dmgs } = await fixture(), a = {};
  hit(a, '20');
  hit(a, 'BROKEN', 'crit');
  hit(a, '28', 'heavy');
  hit(a, '19');
  hit(a, '21');
  assert.deepEqual(dmgs.map(d => d.el.textContent), ['20', '28', '40']);
  assert.match(dmgs[1].el.className, /\bheavy\b/);
  assert.match(dmgs[1].el.className, /\bfracture\b/);
  hit(a, 'BROKEN', 'crit');
  dmgs.at(-1)!.t = .05;
  hit(a, '8');
  assert.deepEqual(dmgs.slice(-2).map(d => d.el.textContent), ['BROKEN', '8']);
});

test('a shield hint and its reduced damage share one place and expire together', async () => {
  const { hit, dmgs } = await fixture(), a = {}, b = {};
  hit(a, 'HIT LARVAE', 'blocked');
  hit(b, '5', 'guarded');
  hit(a, '3', 'guarded');
  assert.deepEqual(dmgs.map(d => d.el.textContent), ['5', 'HIT LARVAE · 3']);
  assert.match(dmgs[1].el.className, /blocked word/);
  hit(b, 'PLATED', 'blocked');
  hit(b, 'GUARDED', 'blocked');
  assert.equal(dmgs.length, 3);
  assert.equal(dmgs[2].el.textContent, 'PLATED');
});

import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { Vector3 } from 'three';
import { SP } from '../src/gfx/vfx/atlas';
import type { EmitOpts, FX } from '../src/gfx/fx';
import { RECIPES } from '../src/gfx/vfx/recipes';
import { strokeTime } from '../src/systems/strike-pose';
import { buildGame, close } from './built-world';

after(close);

test('impact silhouettes survive reduced motion and zero flashes without covering the floor', () => {
  for (const calm of [false, true]) for (const strobe of [0, 1]) {
    const layers: EmitOpts[] = [], delays: number[] = [];
    let flashes = 0;
    const p = new Vector3(0, 1, 0), d = new Vector3(1, 0, 0);
    const fx = {
      cam: new Vector3(0, 1, -4), calm, strobe,
      emit(_p: Vector3, layer: EmitOpts) { layers.push(layer); },
      flash() { flashes++; },
      play(name: string, at: Vector3, s = 1) {
        RECIPES[name](this as unknown as FX, { p:at, d, s, k:0, paint:null, tint:0xeebb44 });
      },
      after(t: number, name: string, at: Vector3) { delays.push(t); this.play(name, at); },
    };
    const has = (id: number) => layers.some(layer => layer.sprite === id);
    fx.play('hit.blade', p);
    assert.ok(has(SP.SPARKLE) && has(SP.CHIP));
    assert.equal(has(SP.FLASH), !!strobe && !calm);
    assert.equal(flashes, strobe && !calm ? 1 : 0);
    const light = layers.find(layer => layer.sprite === SP.SPARKLE)!;
    layers.length = 0;
    fx.play('hit.thrust', p, 1.6);
    const heavy = layers.find(layer => layer.sprite === SP.SPARKLE)!;
    assert.ok(heavy.life![0] > light.life![1]);
    layers.length = 0;
    fx.play('hit.deflect', p);
    assert.ok(has(SP.HEX) && !has(SP.FLASH) && !has(SP.CHIP));
    assert.equal(has(SP.STREAK), !calm);
    fx.play('hit.counter', p);
    assert.equal(delays.length, strobe && !calm ? 1 : 0);
    const cross = layers.filter(layer => layer.sprite === SP.SLASH);
    assert.equal(cross.length, 2);
    assert.ok(Math.abs(cross[0].rot! - cross[1].rot!) > 1.2);
    assert.ok(layers.every(layer => !layer.flat && layer.life![1] <= .2));
  }
});

test('melee contact in the yard', async t => {
  const { game: g } = await buildGame();
  const { mobs, player:p, state:st, fx } = g;
  const c = g.combat as any;
  const effects: { name:string, point:Vector3 }[] = [], haptics:number[] = [];
  const play = fx.play.bind(fx);
  fx.play = (name, pos, ...rest) => {
    effects.push({ name, point: new Vector3(pos.x, pos.y, pos.z) });
    play(name, pos, ...rest);
  };
  g.haptic = ms => haptics.push(ms);
  const labels: { text: string; kind: string; target?: object }[] = [];
  const collect: typeof g.hud.damage = (_, text, kind = '', _when, target) => { labels.push({ text, kind, target }); };
  g.hud = Object.create(g.hud, { damage: { value: collect } });
  st.d.settings.dmgNumbers = false;
  Object.defineProperty(st, 'critChance', {value:0});
  st.equip('shop_blade', 0);
  p.teleport(65, g.terrain.h(65,53), 53, 0);
  const which = (name:string) => effects.filter(e => e.name === name);
  function reset() {
    mobs.clear(); c.resetForTest(); c.target = null; c.extras = [];
    p.yaw = 0; p.controllable = p.grounded = true; p.stopLunge();
    (g as any).stopT = 0; g.time += 1; fx.calm = false;
    labels.length = haptics.length = effects.length = 0;
  }
  function robot(id: string, side = 0) {
    const elite = mobs.elites.find(e => e.def.id === id)?.def;
    const m = mobs.spawn(elite?.kind ?? 'pallet', { level:16, elite, x:p.pos.x+side, z:p.pos.z+2,
      floor:p.pos.y, aggro:true, noLoot:true });
    m.state = 'chase'; m.yaw = Math.PI;
    m.rig.root.position.copy(m.pos); m.rig.root.updateMatrixWorld(true);
    return m;
  }
  await t.test('a plate returns the edge until the actual breaker opens it', () => {
    reset();
    const slag = robot('slag_boss');
    c.target = slag;
    const before = slag.hp;
    c.meleeHit(c.melee.counter);
    assert.ok(slag.mech?.plated && slag.hp < before);
    assert.ok(labels.some(l => l.kind === 'blocked' && l.text === 'GUARDED'));
    assert.ok(!labels.some(l => l.text === 'COUNTER'));
    assert.equal(which('hit.deflect').length, 1);
    assert.equal(which('hit.metal').length, 0, 'the guard does not add a second hot flash');
    assert.equal(which('hit.counter').length, 0);
    assert.equal(which('hit.blade').length, 0);
    g.time += 1;
    c.meleeHit(c.melee.breaker);
    assert.equal(slag.mech?.plated, false);
    assert.equal(which('hit.deflect').length, 1, 'the successful breaker does not bounce');
    assert.equal(which('hit.blade').length, 1);
    assert.ok(haptics[0] < haptics[1]);
  });
  await t.test('damage text distinguishes a turned counter and a clean heavy', () => {
    st.d.settings.dmgNumbers = true;
    try {
      reset();
      const plate = c.target = robot('slag_boss');
      c.meleeHit(c.melee.counter);
      assert.ok(labels.some(l => l.target === plate && l.kind === 'guarded'));
      assert.ok(!labels.some(l => l.kind.includes('riposte')));
      reset();
      const clean = c.target = robot('pallet');
      c.meleeHit(c.melee.heavy);
      assert.ok(labels.some(l => l.target === clean && l.kind.includes('heavy')));
    } finally {
      st.d.settings.dmgNumbers = false;
    }
  });
  await t.test('flanking the same armour changes the answer, a swap never earns the counter accent', () => {
    reset();
    const m = robot('old_reliable');
    c.target = m;
    c.meleeHit(c.melee.light[0]);
    assert.equal(which('hit.deflect').length, 1);
    m.yaw = 0;
    c.meleeHit(c.melee.entry);
    assert.equal(which('hit.blade').length, 1);
    assert.equal(which('hit.counter').length, 0);
  });
  await t.test('a counter through a group crosses only the selected contact in either order', () => {
    for (const reverse of [false,true]) {
      reset();
      const other = robot('pallet', -.8);
      const selected = c.target = robot('pallet', .8);
      if (reverse) mobs.list.reverse();
      c.meleeHit(c.melee.counter);
      assert.ok(other.hp < other.maxHp && selected.hp < selected.maxHp);
      const cuts = which('hit.blade'), answer = which('hit.counter');
      assert.equal(cuts.length, 2);
      assert.equal(answer.length, 1);
      assert.deepEqual(answer[0].point, cuts[reverse ? 0 : 1].point);
      assert.equal(haptics.length, 1);
    }
  });
  await t.test('a 50 ms frame still paints the edge once, a glance recoils without moving the hit or losing the next tap', () => {
    for (const calm of [false,true]) {
      reset(); fx.calm = calm;
      const m = c.target = robot('old_reliable');
      const s = c.melee.light[0];
      c.startSwing(s);
      c.swingT = s.hitAt - .001;
      c.update(.05,.05);
      const held = c.swingT, hp = m.hp, peak = strokeTime(s, held, true);
      assert.equal(p.actionT, peak);
      assert.equal(which('hit.deflect').length, 1);
      const wake = c.trail;
      assert.ok(wake.count >= 2);
      g.input.press('attack'); g.input.release('attack'); g.input.update(.033);
      g.time += .033; c.update(.033,.033); g.input.endFrame();
      assert.equal(c.swingT, held);
      assert.equal(m.hp, hp);
      assert.equal(wake.active, false);
      assert.ok(calm ? p.actionT === peak : p.actionT < peak);
      wake.tick(.115);
      assert.equal(wake.busy, false);
      (g as any).stopT = 0;
      for (let i=0; i<10 && p.action !== 'sword2'; i++) { g.time += .033; c.update(.033,.033); }
      assert.equal(p.action, 'sword2');
      assert.equal(m.hp, hp);
    }
  });
});

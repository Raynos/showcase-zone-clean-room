import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Mesh } from 'three';
import type { Npcs } from '../src/systems/npcs';
import { buildGame, close, load, type Built } from './built-world';

let built: Built, cast: Npcs, cart: Mesh;
const tick = () => cast.update(.1, .1);
const approach = () => {
  built.game.player.teleport(-18.1, .06, -11.4, Math.PI);
  tick();
};
before(async () => {
  built = await buildGame({ save(d) {
    d.flags.haul_sent = 2;
    d.flags.haul_sound = 1;
  } });
  cast = built.game.npcs;
  cart = cast.group.getObjectByName('Dobbin’s handcart') as Mesh;
  assert.ok(cart?.isMesh);
});
after(close);

// Go through the normal context action. Only the DOM is replaced.
function inspect() {
  const { game: g } = built;
  const panels = g.panels, before = JSON.stringify(g.state.d);
  let text = '';
  try {
    g.panels = { notice: (...lines: string[]) => { text = lines.join(' ').replace(/<[^>]+>/g, ''); } };
    g.input.press('interact');
    g.interact.update();
    assert.equal(g.interact.current?.id, 'dobbin_cart');
    assert.ok(text.includes('Dobbin Pike'));
    assert.match(text, /road crane at Pallet Docks’ north entrance/);
    assert.equal(JSON.stringify(g.state.d), before, 'inspection is read only');
    return text;
  } finally {
    g.input.release('interact');
    g.panels = panels;
  }
}

test('the saved refit is present at boot and never depends on the porter being on shift', () => {
  const { game: g } = built;
  const initial = cart.geometry;
  approach();
  assert.equal(cart.geometry, initial);
  assert.match(inspect(), /Oak boards · whole.*Brake blocks · spliced.*Brass wheel bands · next/);
  g.env.hour = 23;
  g.state.setFlag('shift_party', 1);
  tick();
  assert.ok(cast.find('folk5')!.guest);
  assert.ok(cart.visible && cart.parent?.visible);
  assert.equal(cart.geometry, initial);
  g.state.setFlag('shift_party', 0);
  g.env.hour = 12;
  tick();
});

test('real crane receipts fit all three parts on arrival, replace wear and survive reload', async () => {
  const { game: g, mod, stamp } = built;
  const { sendLoad, splitLoad } = await load<typeof import('../src/systems/crane-order')>('/src/systems/crane-order.ts');
  const s = g.state;
  delete s.d.flags.haul_sent;
  delete s.d.flags.haul_sound;
  approach();
  assert.match(inspect(), /Oak boards · next.*Brake blocks · needed.*Brass wheel bands · needed/);
  const broken = cart.geometry;
  s.setFlag('haul_sound', 7);
  tick();
  assert.equal(cart.geometry, broken, 'quality bits cannot install missing parts');
  s.setFlag('haul_sound', 0);
  s.d.level = 4;
  s.setFlag('gate_g12');
  const order = (whole: boolean) => {
    const before = cart.geometry, sent = s.flag('haul_sent');
    let disposed = 0;
    before.addEventListener('dispose', () => disposed++);
    g.player.teleport(57, 2, 113);
    s.d.playTime = s.flag('haul_next') + 1;
    if (!whole) {
      assert.ok(splitLoad(s, sent));
      approach();
      assert.equal(cart.geometry, before, 'nothing arrives until the offcut is collected');
      g.player.teleport(53, 2, 113);
    }
    assert.ok(sendLoad(s, sent, whole));
    tick();
    assert.ok(!cart.visible);
    const reload = new mod.state.State();
    assert.equal(reload.flag('haul_sent'), sent + 1);
    assert.equal(reload.flag('haul_sound'), s.flag('haul_sound'));
    approach();
    assert.ok(cart.visible);
    assert.equal(disposed, 1);
    assert.notDeepEqual(cart.geometry.attributes.position.array, before.attributes.position.array);
    assert.ok(cart.geometry.index!.count / 3 < 5000 && !cart.children.length);
    return inspect();
  };
  assert.match(order(true), /Oak boards · whole.*Brake blocks · next/);
  assert.match(order(false), /Brake blocks · spliced.*Brass wheel bands · next/);
  assert.match(order(true), /Brass wheel bands · whole.*Next refit · oak boards/);
  assert.match(order(false), /Oak boards · spliced.*Brake blocks · spliced.*Next refit · brake blocks/);
  assert.match(order(true), /Brake blocks · whole.*Brass wheel bands · whole.*Next refit · brass wheel bands/);
  assert.match(order(false), /Brass wheel bands · spliced.*Next refit · oak boards/);
  const mixed = cart.geometry;
  s.setFlag('haul_sound', 7);
  tick();
  assert.notEqual(mixed, cart.geometry, 'same delivery count, different repairs');
  const whole = cart.geometry;
  s.setFlag('haul_sent', 301);
  tick();
  assert.equal(cart.geometry, whole);
  assert.match(inspect(), /Next refit · brake blocks/);
  assert.equal(g.worldStampNow(), stamp);
});

test('solid bed, open paths and one prompt that yields to the porter and other screens', () => {
  const { game: g, stamp } = built;
  const { x, z } = cart.position;
  const prompts = g.interact.list.filter(i => i.id === 'dobbin_cart');
  assert.equal(prompts.length, 1);
  assert.ok(prompts[0].priority! < 0);
  assert.notEqual(g.ground.check(x, .06, z), 'ok');
  for (const [px, pz] of [[-18.1,-11.4], [-21.16,-11.29], [-22.15,-13.03], [-22.6,-12.9]]) {
    assert.equal(g.ground.check(px,.06,pz), 'ok');
  }
  for (let i = 0; i <= 32; i++) {
    assert.equal(g.ground.check(-22, .06, -10 - i / 4), 'ok');
    const a = i * Math.PI / 32;
    assert.equal(g.ground.check(-22 + 10.8 * Math.cos(a), .06, -10.8 * Math.sin(a)), 'ok');
  }
  const porter = cast.find('folk5')!;
  const panels = g.panels;
  g.panels = { notice() {}, modalOpen: true };
  approach();
  assert.equal(prompts[0].enabled!(), false);
  g.panels.modalOpen = false;
  g.interior = 'vault';
  tick();
  assert.ok(!cart.parent!.visible && !prompts[0].enabled!());
  g.interior = null;
  for (let i = 0; i < 300 && (porter.x < -22.61 || !porter.rig); i++) tick();
  g.player.teleport(-21.6,.06,-12.1);
  g.camera.position.set(-19, 2.1, -9);
  g.camera.lookAt(porter.x, 1.4, porter.z);
  g.camera.updateMatrixWorld();
  g.cameraRig.snap(0);
  assert.ok(prompts[0].enabled!());
  g.interact.update();
  assert.equal(g.interact.current?.id, 'npc_folk5');
  g.panels = panels;
  // A returning player whose old position is now under the bed must land on open ground.
  Object.assign(g.state.d, { playTime: 500, pos: [x,.06,z], world: 'older' });
  const safe = g.placeFromSave();
  assert.equal(g.placed.how, 'other-world');
  assert.equal(g.ground.check(safe.x, safe.y, safe.z), 'ok');
  assert.equal(g.worldStampNow(), stamp);
});

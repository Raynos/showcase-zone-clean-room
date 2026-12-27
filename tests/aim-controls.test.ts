import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Vector3 } from 'three';
import { GUNS } from '../src/data/moves';
import { buildGame, close } from './built-world';

// Static firing lane above the yard. Fixed manual sight lines in metres,
// never a lookup of the requested weak point or a correction after a miss.
let g: any;
const dt = 1 / 60;
before(async () => {
  Object.assign(globalThis, {innerWidth: 852, innerHeight: 393});
  g = (await buildGame()).game;
  g.state.d.level = 9;
  g.player.teleport(65, 30, 80, Math.PI);
  g.player.controllable = g.player.grounded = true;
  g.state.d.settings.adsMode = 'hold';
  g.camera.position.set(65, 31.6, 80);
  g.cameraRig.setView('first', true);
});
after(close);

function tick(count = 1, step = dt) {
  for (let j = 0; j < count; j++) {
    g.time += step;
    g.combat.update(step, step);
    g.combat.shooter.updateSight(step);
    g.input.endFrame();
  }
}
function equip(id: string) {
  const {combat: c, state: s, input: i} = g;
  i.discardActions(); i.endFrame(); g.mobs.clear(); c.resetForTest();
  s.giveWeapon(id); s.equip(id, s.d.active); c.setHolster(false);
  g.camera.lookAt(65, 31.6, 110);
  tick(60);
  return c.shooter;
}
function stage(prime = false) {
  const slot = g.mobs.elites.find((e: any) => e.def.id === 'plumb_prime');
  const m = g.mobs.spawn(prime ? 'drone' : 'riveter', {
    ...(prime ? {...slot.def, elite: slot.def} : {level: 13}), x: 65, z: 70, floor: 30, noLoot: true,
  });
  if (prime) slot.mob = m;
  m.yaw = m.rig.root.rotation.y = 0;
  m.pose.action = m.state = 'idle';
  for (let j = 0; j < 40; j++) m.rig.update(dt, m.pose);
  return m;
}

test('the final camera, reticle, actual shot and ordered field receipts agree', t => {
  // Keep normal dispersion and damage rolls reproducible.
  let seed = 173;
  t.mock.method(Math, 'random', () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296));
  const {input: i, camera: cam, state: s} = g;
  const rivets = s.d.quests.b5_calib = {state: 'active', prog: [0]};
  g.field.runner.update(0);
  for (const weapon of ['trainer_bow', 'rivet_rifle']) {
    const sh = equip(weapon);
    const shoot = (zone: string, x: number, y: number, z: number) => {
      if (sh.kind === 'bow') { i.press('fire2'); tick(40); }
      cam.lookAt(x, y, z);
      sh.updateSight(dt);
      assert.equal(sh.info().zone, zone);
      assert.equal(sh.overlay.sig.part, zone);
      assert.ok(Math.abs(g.cameraRig.aimDist - cam.position.distanceTo(sh.aimPt)) < 1e-5);
      if (sh.kind === 'bow') i.release('fire2');
      else { i.press('attack'); i.release('attack'); }
      tick(55);
    };
    stage(); i.press('aim'); tick(50);
    const was = rivets.prog[0];
    shoot('DRUM', 65.08, 32.20, 69.82);
    assert.equal(rivets.prog[0], was);
    shoot('EYE', 64.66, 32.03, 70.30);
    assert.equal(rivets.prog[0], was + 1, weapon);
    g.mobs.clear(); stage(true);
    const prime = s.d.quests.b3_level = {state: 'active', prog: [0, 0]};
    g.field.runner.update(0);
    shoot('LENS', 65.01, 33.19, 70.64);
    assert.equal(prime.prog[0], 1, weapon);
    shoot('BUBBLE', 65.01, 33.82, 70.11);
    assert.equal(prime.prog[0], 2, weapon);
    delete s.d.quests.b3_level;
    g.field.runner.update(0);
  }
  assert.equal(rivets.prog[0], 2);
});

test('from behind Prime, the casing takes a grounded aimed shot and rejects pull to the lens', t => {
  const sh = equip('rivet_rifle'), {camera: cam, player: p, input: i} = g;
  try {
    // Teleport clears grounded. This suspended lane never ticks player physics to
    // land us, and the much wider airborne cone can graze the edge of the lens.
    p.teleport(65, 30, 60, 0); p.grounded = true; cam.position.set(65, 31.6, 60);
    const m = stage(true);
    cam.lookAt(65.07, 33.19, 70.64); i.press('aim'); tick(50);
    assert.ok(sh.aim.h === m && !sh.aim.zone);
    i.dragLook(1, 0);
    const {x, y} = sh.assist.update(dt, true);
    assert.deepEqual([x, y], [0, 0]);
    // Check the centre and rim of the normal ADS cone as well as a live trigger.
    const rng = t.mock.method(Math, 'random');
    const point = new Vector3();
    for (let n = 0; n < 16; n++) {
      rng.mock.mockImplementationOnce(() => .99999); // radius
      rng.mock.mockImplementationOnce(() => n / 16, rng.mock.callCount() + 1); // turns
      const hit = sh.solve(point, sh.spreadNow(), 3, true)[0];
      assert.ok(hit.h === m && !hit.zone, 'rim ' + n);
    }
    rng.mock.restore();
    i.press('attack'); tick();
    assert.ok(m.hp < m.maxHp);
    assert.equal(sh.overlay.hmKind, 'body');
  } finally {
    p.teleport(65, 30, 80, Math.PI); p.grounded = true; cam.position.set(65, 31.6, 80);
  }
});

test('a visible eye behind muzzle cover gets neither gold nor a hit', t => {
  const {camera: cam, physics: world, combat: c, input: i} = g;
  t.mock.method(c, 'muzzlePos', (out: Vector3) => out.set(65.55, 31.35, 79.35));
  for (const weapon of ['rivet_rifle', 'trainer_bow']) {
    const sh = equip(weapon), m = stage();
    cam.lookAt(64.66, 32.03, 70.30); i.press('aim'); tick(50);
    for (const z of [79.65, 79.35, 79.17, 78.85]) {
      const wall = world.addBox(z > 79.35 ? 65.30 : 65.55, 31.35, z, .17, .35, .035);
      try {
        world.step(dt); sh.updateSight(dt);
        assert.equal(sh.solve(new Vector3())[0].zone?.def.name, 'EYE');
        assert.equal(sh.info().on, null);
        assert.equal(sh.overlay.sig.part, 'BLOCKED');
        const rounds = sh.mag;
        i.press('attack'); tick(40); i.release('attack'); tick(22);
        if (sh.kind === 'rifle') assert.equal(sh.mag, rounds - 1);
        else assert.ok(sh.sinceShot < .4);
        assert.equal(m.hp, m.maxHp);
      } finally { world.remove(wall); world.step(dt); }
      sh.updateSight(dt);
      assert.equal(sh.info().zone, 'EYE');
    }
  }
});

test('fine touch corrections, flick escape, centred stick and wall entry', () => {
  const sh = equip('rivet_rifle'), {camera: cam, input: i, physics: world} = g;
  stage(); cam.lookAt(64.75, 32.03, 70.30);
  i.press('aim'); tick(50);
  const free = {slow: 1, x: 0, y: 0};
  i.dragLook(-1, 0);
  const fine = sh.assist.update(dt, true);
  assert.ok(fine.slow < 1 && fine.x > 0);
  assert.deepEqual(sh.assist.update(dt, false), free);
  i.endFrame(); i.dragLook(1, 0);
  assert.equal(sh.assist.update(dt, true).x, 0, 'pull cannot reverse a fine correction away');
  i.dragLook(60, 0);
  assert.deepEqual(sh.assist.update(dt, true), free);
  i.endFrame(); i.stick.active = true;
  assert.equal(sh.assist.update(dt, true).x, 0);
  i.stick.active = false; i.dragLook(-1, 0);
  const wall = world.addBox(65, 32, 75, 1, 1, .1);
  try {
    world.step(dt); sh.updateSight(dt);
    assert.deepEqual(sh.assist.update(dt, true), free);
    assert.equal(sh.info().on, null);
  } finally { world.remove(wall); world.step(dt); }
});

test('both triggers share the buffer without making a held rifle automatic', () => {
  const sh = equip('rivet_rifle'), i = g.input;
  i.press('attack'); tick();
  const triggers = g.combat.actionBar().filter((a: any) => a.id === 'fire' || a.id === 'fire2');
  assert.deepEqual(triggers.map((a: any) => a.cdSec), [GUNS.rifle.rof, GUNS.rifle.rof]);
  tick(59);
  assert.equal(sh.mag, 4);
  i.press('reload'); tick(); i.release('reload');
  tick(18); i.press('fire2'); i.release('fire2'); tick(100);
  assert.equal(sh.mag, 4);
  tick(30);
  assert.equal(sh.mag, 5, 'an old tap expires, holding alone cannot fire');
  i.release('attack'); i.press('attack'); tick(); i.release('attack');
  i.press('reload'); tick(); i.release('reload'); tick(132);
  i.press('fire2'); i.release('fire2'); tick();
  assert.ok(sh.reloading);
  tick(10);
  assert.equal(sh.mag, 4, 'a recent tap fires once on completion');
  tick(35); i.press('attack'); i.release('attack'); tick(12);
  assert.equal(sh.mag, 3, 'a tap near the end of the bolt cycle is retained');
  tick(35); i.press('fire2'); i.release('fire2'); tick();
  i.discardActions(); tick(12);
  assert.equal(sh.mag, 3, 'the same buffer is discarded on interruption');
});

test('a held Bolt Driver resumes after reload and after the free swap burst', () => {
  const sh = equip('bolt_driver'), i = g.input;
  sh.mag = 1; i.press('fire2'); tick(25);
  assert.ok(sh.reloading);
  tick(100);
  assert.equal(sh.mag, GUNS.crossbow.mag - 1);
  sh.burst(3, .5, false); tick(13);
  assert.equal(sh.mag, GUNS.crossbow.mag - 1);
  tick();
  assert.equal(sh.mag, GUNS.crossbow.mag - 2);
  i.release('fire2');
});

test('recoil delivers the full impulse, then settles at 30, 60 and 120 Hz', () => {
  for (const hz of [30, 60, 120]) {
    const sh = equip('rivet_rifle'), i = g.input;
    i.press('attack'); tick(1, 1/hz); i.release('attack');
    tick(Math.ceil(.14 * hz), 1/hz);
    assert.ok(Math.abs(sh.climb - GUNS.rifle.kick) < 1e-6);
    tick(hz * 2, 1/hz);
    assert.ok(sh.climb < .0001);
  }
});

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { Physics } from '../src/core/physics';
import { Player } from '../src/entities/player';
import type { Game } from '../src/game';

// Exercise the capsule, footing and floor queries without the rest of the world.
let physics: Physics;
before(async () => {
  physics = await Physics.init();
  physics.addBox(0, -1, 0, 60, 1, 60);
  physics.addBox(20, 2, 5, 3, 2, .25);
});
after(() => physics.world.free());

const steps = [[1/30], [1/60], [1/120], [.011,.039,.016,.008,.045,.021,.023]];
function rig(dts: number[], x = 0) {
  const input = { isTouch: true, moveX: 0, moveY: 0, down: () => false, pressed: () => false };
  const p = new Player({
    scene: new Scene(), physics, input, state: { moveMult: 1 },
    cameraRig: { forward: (out: Vector3) => out.set(0, 0, 1) },
    fx: { dust() {} }, sfx() {},
  } as unknown as Game);
  p.teleport(x, .06, 0, 0);
  let n = 0;
  function advance(time: number, forward = 0, right = 0) {
    input.moveY = forward;
    input.moveX = right;
    while (time > 1e-9) {
      const dt = Math.min(time, dts[n++ % dts.length]);
      p.update(dt);
      physics.step(dt);
      time -= dt;
    }
  }
  advance(.3);
  assert.equal(p.grounded,true);
  return { p, advance };
}

test('an attack ends at the intended distance even when the last step straddles contact', () => {
  for (const dt of steps) for (const profile of ['eyes','sword','dash']) {
    const {p,advance} = rig(dt);
    const dist = profile === 'dash' ? 9 : 3;
    if (profile === 'dash') p.startDash(0, 4, dist, .16);
    else p.startLunge(0, 4, dist, .1875, profile === 'eyes');
    advance(.25);
    assert.ok(Math.abs(p.pos.z-dist) < .005, profile + ' ' + dt + ' ' + p.pos.z);
    assert.equal(p.lungeT,0);
    assert.equal(p.speed2d,0);
    advance(.4);
    assert.ok(Math.abs(p.pos.z-dist) < .005);
  }
});

test('an interrupted dash cannot donate its speed to a stagger, a menu or a new placement', () => {
  for (const interrupt of ['stagger','fall','release','move']) {
    const {p,advance} = rig(steps[3]);
    p.startDash(0,1,9,.16);
    advance(.075);
    assert.ok(p.speed2d > 50);
    if (interrupt === 'stagger') p.stagger(.45);
    if (interrupt === 'fall') p.knockDown();
    if (interrupt === 'release') p.stopLunge();
    if (interrupt === 'move') p.teleport(0,.06,-4);
    const z = p.pos.z;
    advance(.6);
    assert.ok(Math.abs(p.pos.z-z) < .005, interrupt);
    assert.equal(p.lungeT,0);
  }
});

test('a blocked dash never jumps the obstacle or banks distance for the exit', () => {
  for (const dt of steps) {
    const {p,advance} = rig(dt,20);
    p.startDash(0,1,11,.16);
    advance(.21);
    assert.ok(p.pos.z > 4 && p.pos.z < 4.4);
    assert.equal(p.speed2d,0);
    advance(.3,-1);
    assert.ok(p.pos.z < 3);
  }
});

test('sprint release, reversal and hard corners all shed forward motion within a step', () => {
  for (const dt of steps) for (const [forward,right] of [[0,0],[-1,0],[0,1]]) {
    const {p,advance} = rig(dt);
    advance(1.25,1);
    assert.equal(p.sprinting,true);
    assert.equal(p.speed2d,p.sprintSpeed);
    const z = p.pos.z;
    advance(.12,forward,right);
    assert.ok(p.pos.z-z < .53, String(p.pos.z-z));
    assert.ok(p.vel.z < .15, String(p.vel.z));
    if (right) assert.ok(p.vel.x < -6);
    if (forward < 0) assert.ok(p.vel.z < -1);
  }
});

test('near-rim thumb wobble keeps one sprint, backing off ends it and a fresh touch starts at run', () => {
  const {p,advance} = rig(steps[1]);
  advance(.75,1);
  assert.equal(p.sprinting,false);
  advance(.1,1);
  assert.equal(p.sprinting,true);
  for (const amount of [.91,.95,.92,.88]) {
    advance(.06,amount);
    assert.equal(p.sprinting,true);
  }
  advance(.03,.7);
  assert.equal(p.sprinting,false);
  advance(.4,1);
  assert.equal(p.sprinting,false);
  advance(.6,1);
  advance(.2);
  assert.equal(p.speed2d,0);
  advance(.2,1);
  assert.equal(p.speed2d,p.runSpeed);
});

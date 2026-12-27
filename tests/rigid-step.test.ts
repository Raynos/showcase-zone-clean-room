import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Physics, RAPIER } from '../src/core/physics';

test('rigid steps match World.step through contact, moving platforms and recycled collider handles', async () => {
  const control = await Physics.init(), candidate = await Physics.init();
  const up = new Vector3(0, 6, 0), down = new Vector3(0, -1, 0);
  const setUp = (p: Physics) => {
    const floor = p.addBox(0,-1,0,10,1,10);
    const lift = p.addKinematicBox(0,.5,0,1,.2,1);
    const box = p.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,3,0));
    p.world.createCollider(RAPIER.ColliderDesc.cuboid(.3,.3,.3), box);
    return { p, lift, box, floor };
  };
  const a = setUp(control), b = setUp(candidate);
  try {
    for (let i = 0; i < 240; i++) {
      const dt = [1/30, 1/60, 1/120, .1][i % 4];
      for (const {p, lift, box, floor} of [a,b]) {
        if (i < 130) lift.body.setNextKinematicTranslation({x:0, y:.5+Math.abs(Math.sin(.04*i)), z:0});
        if (i === 130) p.removeBody(lift.body);
        if (i === 170) p.remove(floor);
        if (i === 178) p.addBox(0,-1.5,0,10,1,10);
        if (i === 200) p.removeBody(box);
        if (p === control) {
          p.world.timestep = Math.min(dt, 1/30);
          p.world.step();
        } else p.step(dt);
      }
      const inspect = (p: Physics) => {
        const h = p.raycast(up, down, 10);
        const hit = h && [h.collider.handle, h.dist, h.normal.toArray()];
        const handles: number[] = [];
        p.world.forEachCollider(c => handles.push(c.handle));
        return [hit, handles, p.spherecast(up, down, 10, .22)];
      };
      assert.deepEqual(inspect(candidate), inspect(control));
      if (i % 12 === 0 || i === 239)
        assert.deepEqual(candidate.world.takeSnapshot(), control.world.takeSnapshot(), 'step ' + i);
    }
  } finally {
    control.world.free();
    candidate.world.free();
  }
});

test('no proxy sweeps in a rigid world, normal maintenance when soft bodies are present', async () => {
  const p = await Physics.init();
  try {
    const w = p.world;
    let sweeps = 0;
    const scan = w.mapNewSoftBodies.bind(w);
    w.mapNewSoftBodies = () => { sweeps++; scan(); };
    for (let i = 0; i < 10; i++) p.step(1/60);
    assert.equal(sweeps, 0);
    w.softBodies.len = () => 1;
    p.step(1/60);
    assert.equal(sweeps, 1);
  } finally {
    p.world.free();
  }
});

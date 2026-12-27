import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load, type Built } from './built-world';

let world: Built;
before(async () => {
  world = await buildGame();
  world.game.cameraRig.occ = world.game.chunks.camOcc;
});
after(close);

test('a conversation keeps the player on the customer side and returns the original bearing', () => {
  const g = world.game, npcs = g.npcs as any, panel = g.panels;
  const bearing = 1.16, pitch = .27, from = g.player.pos.clone();
  const changed: string[] = [];
  g.panels = { open() {} } as typeof panel;
  try {
    for (const id of ['weapons', 'tinker', 'quest1', 'quest2', 'quest3', 'vend_b1']) {
      const n = npcs.find(id);
      assert.ok(n, id);
      if (!n.rig) npcs.build(n);
      for (const x of [-1.25, 0, 1.25]) {
        const z = id === 'tinker' ? -2 : 2;
        // Spawn placement may move the capsule clear of a shelf or stair.
        g.player.teleport(n.x + x, n.y, n.z + z, .7);
        from.copy(g.player.pos);
        g.cameraRig.snap(bearing, pitch);
        npcs.startTalk(n);
        assert.equal(npcs.speaker, n);
        assert.ok(g.cameraRig.cine);
        assert.equal(g.cameraRig.cine.speakerOnly, true);
        npcs.endTalk();
        if (from.distanceTo(g.player.pos) > .001 || Math.abs(g.cameraRig.yaw - bearing) > .001 ||
            Math.abs(g.cameraRig.pitch - pitch) > .001) changed.push(id + ' at ' + x + ' moved ' + from.distanceTo(g.player.pos).toFixed(2));
      }
    }
    assert.deepEqual(changed, []);
  } finally { g.panels = panel; }
});

test('the lens stays on the counter side of every stock shelf, even from the rear aisle', () => {
  const g = world.game, npcs = g.npcs as any;
  for (let i = 1; i <= 6; i++) {
    const n = npcs.find('vend_b' + i);
    for (const offset of [-3.1,-2.5,-1.79,-.9,0,.5,1.4,1.8,2.5,3.1]) {
      const a=n.baseYaw+offset;
      g.player.pos.set(n.x+2.15*Math.sin(a),n.y,n.z+2.15*Math.cos(a));
      npcs.frameSpeaker({ ...n, rig:null });
      const lens=g.cameraRig.cine!.pos(0);
      const forward=(lens.x-n.x)*Math.sin(n.baseYaw)+(lens.z-n.z)*Math.cos(n.baseYaw);
      assert.ok(forward > .45, n.name + ' at ' + offset + ': ' + forward);
    }
  }
});

test('the dialogue lens clears scenery around the face at open approach angles', () => {
  const g = world.game, npcs = g.npcs as any;
  const { RAY_WORLD } = world.mod.physics;
  const eye = g.player.pos.clone(), dir = eye.clone(), origin = eye.clone();
  const misses: string[] = [];
  for (const n of npcs.list) {
    if (n.path || n.hidden) continue;
    origin.set(n.x, n.y + 1, n.z);
    eye.set(n.x, n.y + n.height * .9 - (n.idle === 'sit' ? .5 : 0), n.z);
    for (let degrees = -180; degrees < 180; degrees += 15) {
      const yaw = degrees * Math.PI / 180;
      dir.set(Math.sin(yaw), 0, Math.cos(yaw));
      // Sample an unobstructed approach from three metres away.
      if (g.physics.raycast(origin, dir, 3.4, RAY_WORLD)) continue;
      g.player.pos.copy(origin).addScaledVector(dir, 3);
      npcs.frameSpeaker({ ...n, rig: null });
      const lens = g.cameraRig.cine!.pos(0);
      dir.subVectors(lens, eye);
      const len = dir.length();
      dir.normalize();
      if (g.physics.spherecast(eye, dir, len, .115, RAY_WORLD) !== null ||
          g.chunks.camOcc.sweep(eye, dir, len, .115) !== null) misses.push(n.id + ' at ' + degrees);
    }
  }
  assert.deepEqual(misses, []);
});

test('Ines stays clear of the decorative porch lamp while speaking and rotating', async () => {
  const g = world.game, npcs = g.npcs as any, n = npcs.find('quest2');
  const { speech } = await load<typeof import('../src/ui/speech')>('/src/ui/speech.ts');
  const lamp = npcs.town.lanterns.find((p: { x: number; z: number }) => Math.hypot(p.x - n.x, p.z - n.z) < 1);
  assert.ok(lamp, 'the porch lamp must be in the fixture');
  if (!n.rig) npcs.build(n);
  const cam = g.camera, player = g.player.pos, renderer = g.renderer;
  player.set(-59.805, .03, -3.281);
  const dx = player.x - n.x, dz = player.z - n.z;
  npcs.talking = n;
  n.mode = 'dialog';
  npcs.frameSpeaker(n);
  const shot = g.cameraRig.cine!, start = shot.pos(0).clone();
  const jaw = n.rig.root.getObjectByName('jaw');
  let t = 0;
  const step = () => {
    const dt = 1 / 30;
    t += dt;
    cam.position.copy(shot.pos(t));
    cam.lookAt(shot.look(t));
    cam.fov = shot.fov!;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    npcs.perform(dt);
    npcs.pose(n, dt, dx, dz, Math.hypot(dx, dz));
    n.rig.root.rotation.y = n.yaw;
    n.rig.update(dt, n.pose);
  };
  try {
    speech.jaw = () => .85;
    for (const [width, height] of [[393,852], [852,393], [1440,900], [393,852]]) {
      // The headless renderer proxy swallows writes to individual properties.
      g.renderer = { width, height } as typeof renderer;
      g.cameraRig.setAspect(width / height);
      for (let i = 0; i < 30; i++) step();
      assert.equal(g.cameraRig.cine, shot);
      assert.ok(cam.position.equals(start), 'rotation moved the lens');
      assert.ok(jaw.rotation.x > .05, 'speech lost the jaw');
      const eyes = n.rig.eyes(start.clone()), mouth = jaw.localToWorld(start.clone().set(0, -.058, .165));
      for (const p of [eyes, mouth]) {
        // Test against the lamp independently of both physics and camera meshes.
        const post = start.clone().set(lamp.x, p.y, lamp.z);
        const dir = start.clone().sub(p).setY(0).normalize();
        const along = Math.max(0, Math.min(start.distanceTo(p), post.clone().sub(p).dot(dir)));
        assert.ok(post.distanceTo(p.clone().addScaledVector(dir, along)) > .28, 'lamp across the face');
        const screen = p.project(cam);
        const expectedX = width === 852 ? -.39 : 0;
        assert.ok(Math.abs(screen.x - expectedX) < .22 && screen.y > .02 && screen.y < .6,
          width + 'px face outside the dialogue opening ' + screen.toArray());
      }
    }
  } finally {
    g.renderer = renderer;
    speech.jaw = undefined;
    speech.clear();
  }
  for (let i = 0; i < 16; i++) step();
  assert.ok(jaw.rotation.x < .01, 'mouth failed to close at the end of the line');
});

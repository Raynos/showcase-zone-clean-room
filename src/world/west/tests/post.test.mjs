import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, load, close } from '../../../../tests/built-world.ts';

const dt = 1 / 30;
let g, p, post, mounts, course, stamp, seconds;
const flag = 'biscuit_petition';
before(async () => {
  ({ game: g, stamp } = await buildGame({
    game: game => { game.dev = true; },
    save: d => {
      d.pbs = { riding: 33.25, hover_score: 24700 };
      d.quests.q_horse = { state: 'active', prog: [0] };
      d.track = 'q_horse';
      d.hour = 23;
      d.found.dispatch_1 = true;
      d.flags.dispatch_2_night = 212;
    },
  }));
  p = g.player;
  post = waPost;
  course = waRiding.course;
  mounts = (await load('/src/world/west/kitB.ts')).B.mounts;
});
after(close);

function frame(x = 0, z = 0, button) {
  const f = g.cameraRig.forward(p.pos.clone());
  g.input.moveX = -x * f.z + z * f.x;
  g.input.moveY = x * f.x + z * f.z;
  if (button) g.input.press(button);
  p.update(dt);
  const at = p.pos.clone();
  g.watchStuck(dt);
  assert.ok(at.distanceToSquared(p.pos) < 1e-6, 'rescue at ' + at.toArray());
  waRiding.system.update(dt);
  post.system.update(dt);
  g.physics.step(dt);
  g.interact.update();
  g.input.endFrame();
  if (button) g.input.release(button);
  seconds += dt;
}

function use(id) {
  assert.equal(g.interact.current?.id, id, 'at ' + p.pos.toArray());
  frame(0, 0, 'interact');
}

function begin(horse = false) {
  p.setMode(null);
  p.teleport(-105.2, g.terrain.h(-105.2, 69) + .06, 69, -1.75);
  g.physics.step(dt);
  if (horse) {
    mounts.hPos.copy(p.pos);
    mounts.hYaw = p.yaw;
    g.interact.list.find(i => i.id === 'horse_mount').onUse();
  }
  for (let i = 0; i < 8; i++) frame();
  seconds = 0;
  use('petition_take');
  assert.ok(post.run());
  assert.equal(mounts.state(), horse ? 'horse' : 'none');
}

function go(x, z, radius = 2, jumpZ) {
  for (let i = 0; i < 450; i++) {
    const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < radius) return;
    const jump = p.pos.z < jumpZ;
    if (jump) jumpZ = undefined;
    frame(dx / d, dz / d, jump ? 'jump' : undefined);
    assert.equal(g.activeCourse, null);
  }
  assert.fail('missed ' + [x, z] + ' from ' + p.pos.toArray());
}

test('time out, retry, yield to the real lap, death, travel, discontinuity and save mid-letter', () => {
  begin();
  const left = post.run().left;
  g.paused = true;
  post.system.update(60);
  g.paused = false;
  assert.equal(post.run().left, left);
  post.system.update(left + .01);
  assert.equal(post.run(), null);
  begin();
  course.start();
  post.system.update(dt);
  assert.equal(post.run(), null);
  assert.equal(g.activeCourse, course);
  g.interact.update();
  assert.notEqual(g.interact.current?.id, 'petition_take');
  course.cancel(true);
  begin();
  g.combat.die();
  assert.equal(post.run(), null);
  g.combat.respawn();
  begin();
  g.travelling = true;
  post.system.update(dt);
  g.travelling = false;
  assert.equal(post.run(), null);
  begin();
  g.state.save();
  const save = g.state.constructor.load();
  assert.equal(save.flags[flag], undefined);
  p.teleport(-109, 1.6, -150);
  frame();
  assert.equal(post.run(), null);
  assert.notEqual(g.interact.current?.id, 'petition_deliver');
  assert.equal(g.state.flag(flag), 0);
});

test('real rails, hand press and counterflow preserve the loaner quest, old results, gates and night mail', () => {
  const st = g.state;
  const snapshot = () => {
    const { pbs, quests, track, scrip, flags, inv, found } = st.d;
    const { [flag]: _, ...others } = flags;
    return structuredClone({ pbs, quests, track, scrip, others, inv, found });
  };
  const mail = band => g.interact.list.find(i => i.id === 'dispatch_' + band + '_night').enabled();
  assert.equal(mail(1), true);
  assert.equal(mail(2), false);
  const before = snapshot();
  const times = [];
  for (const mounted of [false, true]) {
    begin(mounted);
    go(-136, 62); go(-170, 53); go(-215, 47, 3);
    go(-218, 28);
    if (mounted) {
      go(-218, 4, 2, 16.5);
      assert.ok(post.run().landing, 'crossing is pending until touchdown');
      assert.equal(post.run().mark, 'none');
      go(-205, 4);
      assert.equal(post.run().mark, 'flying');
    } else {
      go(-206, 12.5, .8); go(-207, 5, 1); go(-221.4, 7.6, .7);
      use('petition_stamp');
      assert.equal(post.run().mark, 'hand');
    }
    go(-157, -2, 4); go(-123, 0, 4); go(-117, -18, 3); go(-112, -59, 3);
    if (mounted) {
      go(-112, -112, 3, -87.5);
      assert.equal(post.run().mark, 'double');
    } else {
      go(-107, -92, .7); go(-107, -101, .7);
    }
    go(-119, -144, 3); go(-109, -151, 2);
    use('petition_deliver');
    assert.equal(mounts.state(), 'none');
    assert.equal(post.run(), null);
    assert.equal(st.constructor.load().flags[flag], mounted ? 2 : 1);
    assert.deepEqual(snapshot(), before);
    assert.equal(mail(1), true);
    assert.equal(mail(2), false);
    assert.equal(g.worldStampNow(), stamp);
    for (let i = 0; i < 30; i++) frame();
    const signal = g.scene.getObjectByName('Horse tap signal');
    assert.equal(signal.visible, true);
    assert.equal(signal.children[1].visible, mounted, 'a second shoe for two flying stamps');
    if (mounted) {
      use('horse_mount');
      assert.equal(mounts.state(), 'horse');
    }
    times.push(seconds);
  }
  assert.ok(times[0] > times[1] + 15, times.join(' / '));
});

test('a missed fence can be retried, jumping it backwards does not operate the press', () => {
  begin(true);
  go(-136, 62); go(-170, 53); go(-215, 47, 3); go(-218, 28);
  go(-218, 11.1, .8);
  for (let i = 0; i < 16; i++) frame(0, -1);
  assert.ok(p.pos.z > 10 && p.speed2d < 1, 'the rail stops a gallop');
  assert.equal(post.run().mark, 'none');
  go(-207, 13); go(-207, 4); go(-213, 3, 1);
  for (let i = 0; i < 48; i++) frame();
  go(-218, 8, .6);
  frame(0, 1, 'jump');
  go(-218, 26, 2);
  assert.equal(post.run().mark, 'none');
  for (let i = 0; i < 48; i++) frame();
  go(-218, 4, 2, 16.5);
  go(-205, 4);
  assert.equal(post.run().mark, 'flying');
  post.system.update(100);
});

test('a rider can take the hand press, mount again and keep a better seal', () => {
  begin(true);
  const previous = g.state.flag(flag);
  go(-136, 62); go(-170, 53); go(-215, 47, 3); go(-218, 28);
  go(-206, 12.5, 1.2); go(-206, 5, 2); go(-221, 8, 1);
  use('petition_stamp');
  assert.equal(mounts.state(), 'none');
  for (let i = 0; i < 12; i++) frame();
  use('horse_mount');
  assert.equal(mounts.state(), 'horse');
  go(-205, 4); go(-157, -2, 4); go(-123, 0, 4); go(-117, -18, 3);
  go(-112, -59, 3); go(-107, -93, 1); go(-107, -102, 2);
  go(-119, -144, 3); go(-109, -151, 2);
  assert.equal(post.run().mark, 'hand');
  use('petition_deliver');
  assert.equal(g.state.constructor.load().flags[flag], Math.max(1, previous));
});

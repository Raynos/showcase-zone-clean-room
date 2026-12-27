import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Mesh } from 'three';
import { buildGame, close } from './built-world';

after(close);

test('Hob takes Dobbin’s load on the rescue line, then joins the last dance', async () => {
  const { game: g, stamp } = await buildGame();
  const cast = g.npcs, hob = cast.find('folk13')!, porter = cast.find('folk5')!;
  const job = porter.job!, parcel = cast.group.getObjectByName('work-freight') as Mesh;
  const tick = (n = 1) => { for (let i = 0; i < n; ++i) cast.update(.05, .05); };
  const prompt = g.interact.list.find(i => i.id === 'npc_folk13')!;
  const count = g.interact.list.length;
  g.env.hour = 12;
  g.player.teleport(-23.6, .06, -8.5);
  g.state.d.flags.shift_chapter = 4;
  g.state.d.flags.haul_sent = 3;
  tick(35);
  assert.equal(hob.title, 'Stablehand');
  assert.ok(hob.prop && !hob.job && !cast.group.getObjectByName('Hob’s North Wire'));
  const stable = hob.prop, far = hob.farProp;
  g.state.d.flags.shift_hob = 1;
  tick(3);
  assert.ok(!stable.parent && !far?.parent && !hob.prop);
  assert.equal(hob.title, 'North Wire rigger');
  assert.equal(prompt.pos, hob.ipos);
  assert.ok(prompt.pos.x === hob.x && prompt.pos.z === hob.z);
  assert.equal(g.ground.check(hob.x, hob.y, hob.z), 'ok');
  assert.ok(hob.x > -21.25 && Math.hypot(hob.x + 22, hob.z) > 11.55, 'clear of north road and ring');
  g.state.d.flags.shift_wedge = 1;
  tick();
  assert.equal(hob.prop!.parent, hob.rig!.sockets.handL);
  const wire = cast.group.getObjectByName('Hob’s North Wire')!;
  const grab = wire.getObjectByName('Parcel grab')!, lever = wire.getObjectByName('Hob’s lever')!;
  const trolley = wire.getObjectByName('North Wire trolley')!;
  const end = hob.ipos.clone(), grip = end.clone();
  const geometry = (wire.children[0] as Mesh).geometry;
  const save = JSON.stringify(g.state.d);
  let caught = false, overhead = false, sent = false, pulled = false, empty = false;
  for (let i = 0; i < 590; i++) {
    tick();
    const t = (job.elapsed + job.period / 2) % job.period;
    if (hob.pose.action === 'interact' && hob.pose.actionT > .37 && hob.pose.actionT < .51) {
      const tip = lever.localToWorld(end.set(0, 1, 0));
      assert.ok(tip.distanceTo(hob.rig!.sockets.handR.getWorldPosition(grip)) < .015, 'hand on lever');
      pulled = true;
    }
    if (t > 2.5 && t < 2.68) {
      assert.ok(parcel.visible && Math.abs(parcel.position.y - .055) < .001);
      assert.ok(grab.position.distanceTo(end.copy(parcel.position).setY(.395)) < .001);
      caught = true;
    }
    if (t > 5.5 && t < 9.2) {
      assert.ok(parcel.visible && parcel.position.y > 4 && trolley.position.y > 5.5);
      assert.ok(grab.position.distanceTo(end.copy(parcel.position).setY(parcel.position.y + .34)) < .001);
      overhead = true;
    }
    if (t > 10.47 && t < 10.54) {
      assert.ok(parcel.visible && Math.abs(parcel.position.x + 31.45) < .001 && parcel.position.y > 5);
      sent = true;
    }
    if (t > 11 && t < 12) { assert.ok(!parcel.visible); empty = true; }
  }
  assert.ok(caught && overhead && sent && pulled && empty);
  assert.equal(JSON.stringify(g.state.d), save);
  assert.equal((wire.children[0] as Mesh).geometry, geometry, 'the route reuses its furniture');
  g.state.d.flags.shift_crew = 1;
  tick();
  assert.equal(hob.title, 'Relief crew');
  assert.notEqual((wire.children[0] as Mesh).geometry, geometry);
  assert.ok(wire.children.length <= 6 && wire.children.reduce((sum, m) => sum + (m as Mesh).geometry.index!.count / 3, 0) < 4000);
  const work = hob.ipos.clone(), flags = g.state.d.flags;
  flags.shift_party = 1;
  g.env.hour = 22;
  g.player.teleport(-15, .06, 8);
  tick(21);
  const opening = hob.ipos.clone();
  let dance = 0;
  for (let i = 0; i < 160; ++i) {
    tick();
    assert.ok(hob.guest && !hob.prop!.visible && !parcel.visible);
    assert.equal(g.ground.check(hob.x, hob.y, hob.z), 'ok');
    for (const n of cast.list) if (n !== hob && n.guest) assert.ok(n.ipos.distanceTo(hob.ipos) > .9, n.name);
    dance = Math.max(dance, hob.ipos.distanceTo(opening));
  }
  assert.ok(dance > .65);
  flags.shift_party = 0;
  g.env.hour = 8;
  tick(22);
  assert.ok(!hob.guest && hob.ipos.distanceTo(work) < .001);
  assert.equal(g.interact.list.length, count);
  assert.equal(g.worldStampNow(), stamp);
});

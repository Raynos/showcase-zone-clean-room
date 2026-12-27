// The residents in the built world, including real rig sockets, plate requests,
// the player's collision capsule and the interactable list used on a phone.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Npc, Npcs } from '../src/systems/npcs';
import type { TownInfo } from '../src/world/town';
import { ARRIVAL } from '../src/world/layout';
import type { System } from '../src/game';
import { buildGame, close } from './built-world';

let game: any, cast: Npcs, traffic: System;
const tick = (count = 1) => { for (let i = 0; i < count; i++) cast.update(.1, .1); };
const local = (id: string) => cast.find(id)!;
const prompt = (n: Npc) => game.interact.list.find((p: any) => p.id === 'npc_' + n.id);
const town = ['quest1', 'quest2', 'quest3', 'stable', 'tinker', 'weapons', 'folk2'];

before(async () => {
  ({ game } = await buildGame({
    // Capture the traffic system when vista installs the schedule. Advance it
    // on its own so the test never has to drive the DOM or simulated audio.
    game(g) {
      let cf = g.cratefall;
      Object.defineProperty(g, 'cratefall', {
        get: () => cf,
        set(value) { traffic = g.systems.at(-1); cf = value; },
      });
    },
  }));
  cast = game.npcs;
  game.env.hour = 12;
  game.player.pos.set(-30, .06, 6);
  tick(22);
});
after(close);

test('First Day keeps Odell through a small overshoot of the meeting spot', () => {
  const n=local('quest1'), p=game.player.pos, entry=p.clone(), before=game.interact.current;
  const at=(x:number,z:number)=>{p.set(x,.06,z);game.interact.update();return game.interact.current?.id;};
  try {
    assert.notEqual(at(-39.7,5.2),'npc_quest1','the outer band cannot start a conversation');
    assert.equal(at(n.x+1,5.6),'npc_quest1');
    assert.equal(at(-39.7,5.2),'npc_quest1','1.22 s of forward stick on the arrival heading');
    assert.notEqual(at(-41,5.2),'npc_quest1');
    assert.equal(at(n.x+1,5.6),'npc_quest1');
    game.state.d.quests.q_welcome={state:'done',prog:[1,1]};
    assert.notEqual(at(-39.7,5.2),'npc_quest1','regular radius after the first job');
  } finally {
    delete game.state.d.quests.q_welcome;
    p.copy(entry); game.interact.current=before;
  }
});

test('the Brasswick survey keeps the clock passage and shop counters on open paving', () => {
  const { roofs } = game.town as TownInfo;
  assert.equal(roofs.filter(r => r.kind === 'stall').length, 5);
  assert.ok(roofs.find(r => r.kind === 'arch')?.open);
  const covered = (x: number, z: number) => roofs.some(r => {
    const co = Math.cos(r.yaw), si = Math.sin(r.yaw);
    const across = (x-r.x)*co-(z-r.z)*si, deep = (x-r.x)*si+(z-r.z)*co;
    if (Math.abs(across) >= r.w/2 || Math.abs(deep) >= r.d/2) return false;
    return r.kind === 'arch' ? Math.abs(across) >= (r.open ?? 0)/2 : deep < r.d/2 - (r.open ?? 0);
  });
  for (let x=-104;x<4;x++) assert.ok(!covered(x,0), 'Main street at '+x);
  for (const id of ['weapons','tinker','stable','quest2']) {
    const n = local(id);
    assert.ok(!covered(n.x,n.z),id);
  }
  assert.ok(covered(-48,-14) && covered(-48,14));
});

test('ten jobs finish, deliveries arrive, and the walking routes stay on open ground', () => {
  const workers = cast.list.filter(n => n.job);
  assert.equal(new Set(workers.map(n => n.job!.kind)).size, 10);
  const moving = workers.filter(n => n.job!.post.run);
  assert.equal(moving.length, 4);
  const observed = new Map(moving.map(n => [n, new Set<string>()]));
  const count = workers.map(n => n.job!.completed);
  // Let the same simulation run beyond rendering range. Watch an entire
  // circuit, including the old shortcut through the well in the south court.
  game.player.pos.set(-200, 0, 0);
  let met = false, atInn = false;
  const surveyor = local('folk17'), apprentice = local('folk16');
  assert.ok(surveyor.path && surveyor.path === apprentice.path);
  assert.ok(Math.abs(surveyor.path.len - 197.595) < .1, 'same length and walking cadence as the original circuit');
  const x = Math.sin(ARRIVAL.yaw), z = Math.cos(ARRIVAL.yaw);
  for (let i = 0; i < 1300; i++) {
    tick();
    if (i % 3) continue;
    // Let the residents take their actual steps and corners, without
    // relying on Rook's collision capsule to push them out of the view.
    for (const n of [surveyor, apprentice]) {
      const dx = n.x - ARRIVAL.x, dz = n.z - ARRIVAL.z;
      const d = Math.max(-5.5, Math.min(5, dx*x + dz*z));
      assert.ok(Math.hypot(dx-d*x,dz-d*z)>1.8, n.name+' crosses the opening shot at '+[n.x,n.z]);
      assert.ok(Math.hypot(n.x-local('quest1').x,n.z-local('quest1').z)>2.5, n.name+' crosses Odell');
    }
    for (const n of moving) {
      const w = n.job!;
      observed.get(n)!.add(w.speed ? w.lift ? 'loaded' : 'walking' : 'stopped');
    }
    met ||= local('folk16').mode === 'chat';
    atInn ||= local('folk20').x < -61 && local('folk20').z > 5;
    for (const n of cast.list) {
      if (!n.path && !(i === 0 && n.job)) continue;
      assert.equal(game.ground.check(n.x, n.y, n.z), 'ok', n.name + ' at ' + [n.x, n.z]);
      assert.equal(prompt(n).pos.x, n.x);
      assert.equal(prompt(n).pos.z, n.z);
    }
  }
  assert.ok(met, 'walkers stopped for a word');
  assert.ok(atInn, 'Lotte took her break at the inn');
  workers.forEach((n, i) => assert.ok(n.job!.completed > count[i], n.name));
  for (const n of moving) {
    const seen = observed.get(n)!;
    assert.ok(seen.has('walking') && seen.has('stopped'), n.name);
    if (n.job!.kind !== 'lamps') assert.ok(seen.has('loaded'), n.name);
  }
});

test('brooms reach the paving and a delivery survives a conversation', () => {
  const n = local('folk15');
  game.player.pos.set(n.x + 2, n.y, n.z);
  for (let k = 0; k < 28; k++) {
    tick();
    const contact = n.prop!.localToWorld(n.ipos.clone().set(0, -.98, 0));
    assert.ok(Math.abs(contact.y - n.y) < .02, 'bristles on the paving');
  }
  const porter = local('folk5');
  for (let i = 0; i < 300 && porter.job!.lift < 1; i++) tick();
  assert.equal(porter.job!.lift, 1);
  game.player.pos.set(porter.x + 1.5, porter.y, porter.z);
  const start = porter.ipos.clone(), time = porter.job!.elapsed;
  const panels = game.panels;
  game.panels = { current: null, open(name: string) { this.current = name; } };
  prompt(porter).onUse();
  tick(12);
  assert.equal(game.panels.current, 'talk');
  assert.equal(porter.pose.action, 'talk');
  assert.ok(start.equals(porter.ipos));
  assert.equal(porter.job!.elapsed, time);
  game.panels.current = null;
  tick(4);
  assert.notEqual(porter.job!.elapsed, time);
  game.panels = panels;
});

test('the real freighter interrupts work, eyes track down, and work resumes', () => {
  game.player.pos.set(-30, .06, 6);
  const odell = local('quest1'), keeper = local('folk15');
  const cf = game.cratefall;
  cf.callPass({ x: 58, z: 15 });
  let high = 0, low = 10, watched = 0, frozen = -1;
  for (let i = 0; i < 490; i++) {
    game.time += .1;
    traffic.update(.1, .1);
    tick();
    if (!odell.watching || !keeper.watching) continue;
    const eye = odell.pose.eyeAt!;
    assert.ok(eye && eye.x > odell.x);
    high = Math.max(high, eye.y); low = Math.min(low, eye.y);
    if (frozen < 0) frozen = keeper.job!.elapsed;
    assert.equal(keeper.job!.elapsed, frozen);
    watched++;
  }
  assert.ok(watched >= 35 && high > 100 && low < 15, JSON.stringify({ high, low, watched }));
  assert.ok(!odell.watching && !keeper.watching && keeper.job!.elapsed !== frozen);
  assert.equal(odell.pose.eyeAt, undefined);
});

test('the victory flag alone brings a full party, reachable speakers and marked services, then clears', () => {
  const anchors = town.map(id => [local(id).x, local(id).z]);
  game.env.hour = 22;
  game.player.pos.set(-200, 0, 0);
  tick(540);
  assert.ok(local('folk1').hidden);
  assert.ok(local('folk20').hidden && local('folk20').x < -61, 'the scrap runner finished her shift');
  game.state.d.flags.shift_party = 1;
  game.player.pos.set(-23, .06, 6);
  tick(15);
  const guests = cast.list.filter(n => n.guest);
  assert.ok(guests.length >= 12);
  assert.ok(new Set(guests.map(n => n.guest!.part)).size >= 5);
  const dancer = guests.find(n => n.guest!.part === 'reel')!;
  const start = dancer.ipos.clone();
  // Walk up to the speaker and look down the street towards them. A passer-by
  // behind Rook is deliberately excluded from the single interaction prompt.
  const facing = (n: Npc) => {
    const p = game.player.pos.clone(), cam = game.camera;
    game.player.pos.set(n.x, n.y, n.z + 1.5);
    cam.position.set(n.x, n.y + 2.1, n.z + 5);
    cam.lookAt(n.x, n.y + 1.4, n.z);
    cam.updateMatrixWorld();
    game.cameraRig.snap(0);
    assert.ok(prompt(n).enabled(), n.name);
    if (!n.key) {
      game.cameraRig.snap(Math.PI);
      assert.ok(!prompt(n).enabled(), n.name + ' behind Rook');
    }
    game.player.pos.copy(p);
  };
  let far = 0;
  for (let i = 0; i < 80; i++) {
    tick();
    far = Math.max(far, dancer.ipos.distanceTo(start));
    for (const n of guests) {
      assert.ok(!n.hidden && n.rig?.root.visible, n.name);
      facing(n);
      assert.equal(game.ground.check(n.x, n.y, n.z), 'ok', n.name);
      for (const other of guests) if (other !== n) assert.ok(n.ipos.distanceTo(other.ipos) > .9);
    }
  }
  assert.ok(far > 2);
  assert.deepEqual(town.map(id => [local(id).x, local(id).z]), anchors);
  for (const id of town) facing(local(id));
  const odell = local('quest1');
  game.player.pos.set(odell.x + 1, .06, odell.z);
  game.interact.update();
  assert.equal(game.interact.current?.id, 'npc_quest1');
  const marks: number[] = [];
  const hud = game.hud;
  game.hud = { plate(id: string, pos: { y: number }, info: any) {
    if (id === 'nquest1' && info.mark === 'y' && info.markText === '!') marks.push(pos.y);
  } };
  for (const distance of [3, 5, 10, 15, 20]) {
    game.player.pos.set(odell.x - distance, .06, odell.z);
    tick(3);
    (cast as any).plates();
  }
  game.hud = hud;
  assert.equal(marks.length, 5);
  assert.ok(marks.every(y => y > odell.y + 1.72 && y < odell.y + 2.2));
  game.state.d.flags.shift_party = 0;
  game.env.hour = 7; tick(15);
  assert.ok(guests.every(n => !n.guest && !n.hidden));
  game.env.hour = 23; tick(540);
  assert.ok(!cast.list.some(n => n.guest));
});

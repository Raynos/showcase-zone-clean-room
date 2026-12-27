// Run in the fully built world. Use the actual interactables, guard deaths,
// save parser and mesh poses. Only renderer, sound and HUD are stubs.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from './built-world';

let g: any, ev: any, trails: typeof import('../src/systems/drops/trails').TRAILS;
before(async () => {
  g = (await buildGame({ save(d) { d.level = 3; d.flags.left_town = 1; } })).game;
  ev = g.living.events;
  trails = (await load('/src/systems/drops/trails.ts')).TRAILS;
  g.sfx = () => {};
  g.haptic = () => {};
  g.input.moveX = g.input.moveY = 0;
});
after(close);

function place(x: number, z: number) {
  g.player.pos.set(x, g.terrain.h(x, z) + .08, z);
}
function interact(id: string) {
  const it = g.interact.list.find((i: any) => i.id === id);
  assert.ok(it?.enabled(), id + ' is usable');
  assert.ok(g.player.pos.distanceTo(it.pos) < it.radius, id + ' in reach');
  it.onUse();
  return it;
}
function tick(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); ++i) {
    g.time += 1 / 60;
    ev.update(1 / 60, 1 / 60);
  }
}

test('six detours are walkable from the road, reward once and save the discovery', async () => {
  const { bandAt, roadDist } = await load('/src/world/layout.ts');
  const { jobHint } = await load('/src/ui/panels/quests.ts');
  const { QUEST_BY_ID: { q_lenses: lensJob } } = await load('/src/data/quests.ts');
  assert.deepEqual(trails.map(t => t.band), [1, 2, 3, 4, 5, 6]);
  for (const t of trails) {
    const [[x, z], , [tx, tz]] = t.path;
    assert.ok(roadDist(x, z) < 5);
    for (let i = -5; i <= 13; i += .5) {
      place(x + (tx - x) * i / 13, z + (tz - z) * i / 13);
      const p = g.player.pos;
      assert.equal(bandAt(p.x, p.z)?.id, t.band);
      assert.equal(g.ground.check(p.x, p.y, p.z, { surface: true }), 'ok', t.name + ' at ' + i);
    }
    const prev = g.state.d.scrip;
    if (t.band === 3) {
      const d = g.state.d, inv = d.inv;
      d.quests.q_lenses = { state: 'active', prog: [0] };
      d.inv = Object.fromEntries(Array.from({ length: g.state.packSize }, (_, i) => ['carried_' + i, 1]));
      interact('dispatch_3');
      assert.equal(g.state.found('dispatch_3'), false);
      assert.equal(g.state.d.scrip, prev);
      assert.match(jobHint(g, lensJob), /Free one pack slot/);
      d.inv = inv;
      assert.match(jobHint(g, lensJob), /winged signs east of Benchmark/);
    }
    const it = interact('dispatch_' + t.band);
    assert.equal(g.state.d.scrip, prev + 24 + t.band * 12);
    it.onUse();
    assert.equal(it.enabled(), false);
    assert.equal(g.state.d.scrip, prev + 24 + t.band * 12);
    if (t.band === 3) {
      assert.equal(g.state.count('lens'), 2);
      assert.equal(jobHint(g, lensJob), lensJob.mid);
      delete g.state.d.quests.q_lenses;
    }
  }
  assert.equal(g.state.flag('dispatch_found'), 6);
});

test('night relay enforces order and timeout, storm demands a retreat and return, both pay after victory', () => {
  const d = g.living.dispatch, path = trails[0].path;
  g.state.markFound('dispatch_1');
  g.state.setFlag('shift_chapter', 13);
  g.state.setFlag('zone_card');
  g.env.hour = 22;
  place(...path[0]);
  const mail = interact('dispatch_1_night');
  place(...path[2]); d.update(.1); d.update(7);
  assert.equal(g.state.flag('dispatch_night'), 0);
  place(...path[0]); interact('dispatch_1_night');
  place(...path[1]); d.update(.1);
  place(...path[2]); d.update(.1);
  assert.equal(g.state.flag('dispatch_night'), 1);
  assert.equal(mail.enabled(), false);
  g.env.weather = 'storm';
  const charge = interact('dispatch_1_storm');
  d.update(2.3);
  assert.equal(g.state.flag('dispatch_storm'), 0);
  interact('dispatch_1_storm');
  place(...path[1]); d.update(2.3);
  place(...path[2]); d.update(.1);
  assert.equal(g.state.flag('dispatch_storm'), 1);
  assert.equal(charge.enabled(), false);
  g.state.d.playTime += 241;
  assert.ok(mail.enabled() && charge.enabled());
  g.env.hour = 10; g.env.weather = 'clear';
  assert.ok(!mail.enabled() && !charge.enabled());
});

test('each band has a valid drop pad even with unlucky random samples', async () => {
  const { bandAt } = await load('/src/world/layout.ts');
  const random = Math.random;
  try {
    Math.random = () => 0;
    for (const t of trails) {
      place(...t.path[0]);
      const point = ev.pickAim();
      assert.ok(point, t.name);
      assert.equal(bandAt(point.x, point.z)?.id, t.band);
      assert.ok(ev.okSpot(point.x, point.z, 2));
    }
  } finally { Math.random = random; }
});

function land(variant: string) {
  const x = 23, z = 37, y = g.terrain.h(x, z);
  place(x + 2.6, z);
  const id = g.cratefall.placeLanded(x, z, 160);
  const drop = { id, band: 1, x, y, z, eta: .1 };
  ev.begin(drop);
  const e = ev.ev;
  e.variant = variant;
  e.trapArmed = variant === 'trapped';
  ev.landed(drop);
  tick(.1);
  return e;
}
function defeat(m: any) {
  m.state = 'idle';
  m.takeDot(m.maxHp * 2, 0xffffff);
}
function clear(e: any) {
  for (const m of [...e.guards]) if (m.alive) defeat(m);
  tick(.1);
  assert.equal(e.phase, 'clear');
}

test('an ignored drop expires without paying, guards stay local and only surviving slots return after travel', () => {
  const e = land('normal');
  assert.ok(e.spawned && e.guards.length === e.guardN);
  for (const m of e.guards) {
    assert.ok(m.leash <= 11);
    assert.ok(Math.hypot(m.pos.x - e.x, m.pos.z - e.z) <= 5.3);
  }
  defeat(e.guards[0]);
  g.mobs.clear(); tick(.1);
  assert.equal(e.guards.length, e.guardN - 1);
  assert.equal(e.defeated, 1);
  e.left = .04; tick(.1);
  assert.equal(e.phase, 'expired');
  assert.equal(e.guards.length, 0);
  assert.equal(g.state.flag('evt_cratefall'), 0);
  assert.equal(localStorage.getItem(ev.key), null);
});

test('a live fuse prevents reopening, a step cancels prying, payment follows the item and the lid stays open', () => {
  const e = land('trapped');
  e.left = .002;
  clear(e);
  assert.ok(e.left > 11 && e.left <= 12);
  const snap = JSON.parse(localStorage.getItem(ev.key)!);
  assert.ok(snap.left > 11 && snap.killed === e.guardN);
  const start = e.left;
  g.cameraRig.cine = { letterbox: true };
  tick(2);
  g.cameraRig.cine = null;
  assert.equal(e.left, start);
  tick(10);
  assert.ok(e.left < 2);
  const it = interact('cratefall_open');
  assert.ok(!it.enabled());
  place(e.x + 6, e.z);
  tick(1.4);
  assert.equal(e.trapArmed, false);
  assert.ok(e.left > 7 && e.left <= 8);
  place(e.x + 4, e.z); g.interact.update();
  assert.equal(ev.claimHint(e, 4), 'Move closer');
  place(e.x + 2.6, e.z); g.interact.update();
  assert.equal(ev.claimHint(e, 2.6), 'Ready to open');
  place(e.x + 2.6, e.z); interact('cratefall_open');
  tick(.61);
  const model = ev.stage.model;
  assert.ok(model.latch.position.y < -.05 && Math.abs(model.a.rotation.z) < .05);
  place(e.x + 1.6, e.z); tick(.1);
  assert.equal(e.phase, 'clear');
  assert.ok(e.left < 8, 'cancelling a pry cannot refresh the window');
  place(e.x + 2.6, e.z); interact('cratefall_open'); tick(1.9);
  assert.equal(e.phase, 'revealing');
  tick(.39);
  assert.ok(model.a.rotation.z < -.6 && !model.item.visible);
  tick(.8);
  assert.ok(model.item.visible && model.item.position.y > 3);
  assert.equal(g.state.flag('evt_cratefall'), 0);
  const before = g.state.d.scrip;
  tick(1);
  assert.equal(e.phase, 'opened');
  assert.ok(g.state.d.scrip > before);
  assert.equal(g.state.flag('evt_cratefall'), 1);
  tick(5);
  assert.ok(!model.item.visible && model.root.visible && model.a.rotation.z < -1.7);
  ev.pay(e);
  assert.equal(g.state.flag('evt_cratefall'), 1);
});

test('quit on a gold reveal, resume even a day later, reject a stale receipt and sell stack overflow', () => {
  const prior = g.state.flag('evt_cratefall');
  const priorCore = g.state.count('core');
  const e = land('gold');
  clear(e);
  g.state.addItem('kit', 20);
  interact('cratefall_open'); tick(2.6);
  const saved = JSON.parse(localStorage.getItem(ev.key));
  assert.ok(saved.due);
  saved.at -= 86400000;
  const raw = JSON.stringify(saved);
  localStorage.setItem(ev.key, raw);
  ev.ev = null;
  ev.restore();
  assert.equal(ev.ev?.phase, 'revealing');
  const cash = g.state.d.scrip;
  tick(2.2);
  assert.equal(g.state.flag('evt_cratefall_gold'), 1);
  assert.equal(g.state.flag('evt_cratefall'), prior + 1);
  assert.ok(g.state.count('core') > priorCore);
  assert.equal(g.state.count('kit'), 20);
  assert.ok(g.state.d.scrip >= cash + 20);
  localStorage.setItem(ev.key, raw);
  ev.ev = null;
  ev.restore();
  assert.equal(ev.ev, null);
  assert.equal(localStorage.getItem(ev.key), null);
});

test('storm strikes hit guards at the marked spot, leaving the fight cancels the next strike', () => {
  const e = land('storm'), guard = e.guards[0];
  guard.state = 'idle';
  guard.aggro = true;
  place(guard.pos.x, guard.pos.z);
  const pending: (() => void)[] = [];
  const after = g.mobs.after;
  g.mobs.after = (t: number, owner: unknown, fn: () => void) => { assert.equal(t, 1.3); pending.push(fn); };
  try {
    const hp = g.state.d.hp;
    tick(2.6);
    assert.equal(pending.length, 1);
    place(e.x - 6, e.z);
    pending.shift()!();
    assert.equal(g.state.d.hp, hp);
    assert.ok(guard.hp < guard.maxHp);
    assert.equal(guard.state, 'stun');
    tick(5.5);
    assert.equal(pending.length, 1);
    ev.expire();
    pending.shift()!();
    assert.equal(g.state.d.hp, hp);
  } finally { g.mobs.after = after; }
});

test('a real freighter pass honours the surveyed Arc Field pad and keeps the locker through extra traffic', async () => {
  const { startTraffic } = await load('/src/world/vista/traffic.ts');
  const { ZoneEvents } = await load('/src/systems/events.ts');
  const world = Object.create(g);
  world.systems = [];
  world.cratefall = startTraffic(world);
  const events = new ZoneEvents(world);
  place(23, -100);
  const aim = world.cratefall.aim;
  let pad: any;
  world.cratefall.aim = () => (pad = aim());
  world.cratefall.callPass();
  const flight = (dt: number) => {
    world.time += dt;
    for (const sys of world.systems) sys.update(dt, dt);
  };
  flight(.05);
  assert.ok(pad && events.ev);
  const e = events.ev;
  assert.equal(e.phase, 'inbound');
  assert.equal(e.band.id, 6);
  assert.ok(Math.hypot(e.x - pad.x, e.z - pad.z) < .01);
  for (let i = 0; i < 1000 && e.phase === 'inbound'; i++) flight(.05);
  assert.equal(e.phase, 'guarded');
  assert.ok(events.stage.model.root.visible);
  for (let i = 0; i < 8; ++i) world.cratefall.placeLanded(26 + i * 3, 30, 20);
  assert.ok(world.cratefall.landed().some((c: any) => c.id === e.id));
  e.left = .01;
  flight(.05); flight(.05);
  assert.equal(e.phase, 'expired');
  assert.ok(!events.stage.model);
  assert.ok(!world.cratefall.landed().some((c: any) => c.id === e.id));
});

test('chat holds milestone news through scenes, excludes future and relieved machines and stale guard calls', async () => {
  const { Director } = await load('/src/systems/chat/director.ts');
  const { ELITES } = await load('/src/data/enemies.ts');
  const { PAIRS } = await load('/src/systems/chat/lines.ts');
  const chat = { msgs: [] as any[], quietFor: () => 0, post: (_c: string, _name: string, text: string) => chat.msgs.push({ text }) };
  const adv = { def: { name: 'Tester', level: 4, voice: 'vet' }, lastSaid: -500 };
  const advs: any = { list: [adv] };
  const d = new Director(g, chat, advs, ev);
  d.nextT = 90;
  g.state.setFlag('shift_chapter', 0);
  const foreman = ELITES.find((m: any) => m.id === 'foreman');
  assert.ok(!d.known(foreman));
  g.state.setFlag('shift_chapter', 3);
  g.cameraRig.cine = {};
  d.update(9);
  assert.equal(chat.msgs.length, 0);
  g.cameraRig.cine = null;
  d.update(4);
  assert.equal(chat.msgs.length, 1);
  g.state.setFlag('shift_chapter', 11);
  assert.ok(d.known(foreman));
  g.state.setFlag('shift_relieved_foreman', 1);
  assert.ok(!d.known(foreman));
  const drop = ev.ev;
  ev.ev = { id: -1, phase: 'guarded' };
  advs.onSay('crate_here', adv);
  ev.ev.phase = 'clear';
  d.update(3);
  assert.equal(chat.msgs.length, 1);
  ev.ev = drop;
  const pairs = JSON.stringify(PAIRS);
  assert.doesNotMatch(pairs, /Titan|West side only|Killed it twenty/i);
  assert.match(pairs, /Gatecrasher at the south gate/i);
});

test('the atlas follows a single delivery and hands the guide back to its prior route', async () => {
  const { liveDrop, dropName, dropHint, dropPoint } = await load<typeof import('../src/ui/atlasDrop')>('/src/ui/atlasDrop.ts');
  const { navigation, pin } = await load<typeof import('../src/systems/navigation')>('/src/systems/navigation.ts');
  const { Guide } = await load('/src/systems/guide.ts');
  const guide = g.systems.find((s: unknown) => s instanceof Guide);
  const nav = navigation(g), manual = { x: 31, z: 14, label: 'Meet here' };
  const route = () => { guide.update(.3, .3); return nav.trail!.goal; };
  g.state.d.quests.q_welcome = { state: 'done', prog: [1] };
  g.state.d.quests.q_411 = { state: 'active', prog: [0] };
  g.quests.track('q_411');
  const tracked = g.state.d.track;
  place(61, -13);
  assert.equal(route().label, 'Check the case seals');
  pin(g, manual);
  assert.equal(route(), manual);
  const x = 23, z = 37, y = g.terrain.h(x, z);
  const drop = { id: g.cratefall.placeLanded(x, z, 160), band: 1, x, y, z, eta: 2.2 };
  ev.begin({ ...drop, x: x + .4 });
  const e = liveDrop(g)!;
  assert.equal(e.phase, 'inbound');
  assert.equal(dropHint(e), 'Lands in 0:03');
  assert.equal(nav.pin, manual, 'viewing the event leaves the pin in place');
  pin(g, dropPoint(e, nav.pin));
  assert.equal(route().x, x + .4);
  ev.landed(drop);
  assert.equal(e.phase, 'guarded');
  assert.match(dropHint(e), /guards? · [23]:[0-5][0-9] left/);
  assert.equal(dropName({ ...e, variant: 'gold' }), 'Gold drop');
  assert.equal(dropName({ ...e, variant: 'storm' }), 'Storm drop');
  assert.equal(dropHint({ ...e, killed: e.guardN - 1, left: .4 }), '1 guard · 0:01 left');
  assert.equal(dropHint({ ...e, phase: 'clear', trapArmed: true, left: 60 }), 'Wired lid · 1:00 left');
  assert.equal(route().x, x);
  assert.equal(nav.trail!.points.at(-1)!.z, z);
  assert.doesNotThrow(() => JSON.stringify(nav.trail));
  assert.equal(g.state.d.track, tracked);
  const serial = e.serial;
  ev.ev = null; ev.restore();
  const restored = liveDrop(g)!;
  assert.equal(restored.serial, serial);
  assert.notEqual(restored, e);
  assert.equal(route(), manual, 'an old session pin cannot claim a restored delivery');
  pin(g, dropPoint(restored, nav.pin));
  place(x + 2, z);
  assert.equal(route(), manual, 'reaching the drop restores the earlier pin');
  place(61, -13);
  pin(g, dropPoint(restored, nav.pin));
  restored.left = .01;
  tick(.1);
  assert.equal(liveDrop(g), null);
  assert.equal(route(), manual, 'the timer expired on the walk over');
  const next = land('normal');
  clear(next);
  assert.match(dropHint(liveDrop(g)!), /Ready to open/);
  interact('cratefall_open');
  assert.equal(liveDrop(g)?.phase, 'opening');
  pin(g, dropPoint(next, manual));
  pin(g, null);
  tick(2);
  assert.equal(next.phase, 'revealing');
  assert.equal(liveDrop(g), null);
  assert.equal(route().label, 'Check the case seals');
  assert.equal(nav.pin, null, 'an explicit route change wins');
  tick(2);
  assert.equal(next.phase, 'opened');
  assert.equal(liveDrop(g), null);
  assert.equal(g.state.d.track, tracked);
});

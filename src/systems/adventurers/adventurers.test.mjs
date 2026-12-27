// node --test --import tsx src/systems/adventurers/adventurers.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Scene, Vector3 } from 'three';
import { load, close } from '../../../tests/built-world.ts';

let Adventurers, Emitter, square, field, layout;
before(async () => {
  ({ Adventurers } = await load('/src/systems/adventurers.ts'));
  ({ Emitter } = await load('/src/core/util.ts'));
  square = await load('/src/systems/adventurers/square.ts');
  field = await load('/src/systems/adventurers/field.ts');
  layout = await load('/src/world/layout.ts');
});
after(close);

// Use the real schedule, roads, pose and visibility logic. No GL, wall
// clock, combat RNG or actual save. The stand-ins only record poses.
function shift({ night = false, weather = 'clear', playTime = 0 } = {}) {
  const flags = {}, plates = [], said = [];
  const state = { d: { playTime, quests: {}, pbs: {} }, events: new Emitter(), flag: k => flags[k] ?? 0 };
  const set = (key, value = 1) => { flags[key] = value; state.events.emit('flag', { key }); };
  const rig = () => ({ root: new Group(), update() {}, dispose() {}, radius: .6, height: 1, materials: [] });
  const g = {
    state, input: {}, hooks: {}, cameraRig: {}, camera: { position: new Vector3() }, scene: new Scene(), pois: [], plateFns: [], addSystem() {},
    player: { pos: new Vector3(-15, 0, -7), controllable: true }, combat: {}, npcs: { list: [] },
    env: { isNight: () => night, weather }, hud: { plate: id => plates.push(id) }, physics: { raycast: () => null },
    terrain: { h: () => 0, reachable: () => true, slope: () => 0 }, ground: { isOpen: () => true },
    makeRobot: rig, fx: { robotDeath() {}, hitSparks() {}, beam() {} }, sfx() {},
  };
  const drops = { on: new Emitter(), ev: null };
  const people = new Adventurers(g, drops), list = people.list;
  people.onSay = topic => said.push(topic);
  for (const a of list) a.rig = rig();
  const get = id => list.find(a => a.def.id === id);
  function advance(seconds) {
    for (let i = 0; i < Math.round(seconds * 20); i++) people.update(.05, .05);
  }
  return { g, set, state, plates, drops, people, list, advance, said, pip: get('pip'), hollis: get('hollis') };
}

test('the two beginners take turns, demonstrate east, check boots and leave separately', () => {
  const { pip, hollis, advance, list, said } = shift();
  assert.equal(list.length, 13);
  assert.ok(list.some(a => a.band === 1 && a.act === 'hunt'));
  advance(1.5);
  assert.ok(pip.pose.talkK > .8);
  assert.equal(hollis.pose.speak, 0);
  advance(4);
  assert.equal(pip.pose.action, 'point');
  assert.match(hollis.doing, /east/);
  advance(4.5);
  assert.equal(pip.pose.speak, 0);
  assert.ok(hollis.pose.talkK > .8);
  advance(3);
  assert.equal(hollis.pose.action, 'pickup');
  assert.match(pip.doing, /boot/);
  advance(15);
  assert.equal(pip.act, 'move');
  assert.equal(hollis.partner, null);
  assert.equal(hollis.pose.action, null);
  advance(8);
  assert.equal(pip.act, 'shop');
  assert.equal(hollis.act, 'move');
  assert.deepEqual(said, []);
});

test('a sighted courier interrupts one lesson, never speaks or adds plates to the chase', () => {
  const { g, state, set, people, advance, plates, list, said } = shift();
  state.d.quests.q_welcome = { state: 'active' };
  advance(1);
  assert.equal(people.witness, null);
  const mite = new Group();
  mite.name = 'relief-mite';
  mite.position.set(-9, 0, 2.2);
  g.scene.add(mite);
  advance(1.5);
  assert.equal(people.witness.pose.action, 'point');
  assert.equal(list.filter(a => a.doing.includes('signed')).length, 1);
  g.plateFns[0]();
  assert.deepEqual(plates, []);
  set('shift_trail');
  advance(.1);
  assert.equal(people.witness, null);
  assert.deepEqual(said, []);
});

test('no imaginary bell or medals, including zero times and score runs', () => {
  const { state, set } = shift();
  const { courseNews, townNews, repairNews } = square;
  assert.equal(townNews(state), null);
  state.d.pbs = { riding: 0, range: Infinity, hover_score: 4999 };
  assert.equal(courseNews(state), null);
  state.d.pbs.riding = 42;
  state.d.pbs.hover_score = 30000;
  assert.match(courseNews(state, 'riding').label, /Riding Course silver/);
  assert.match(courseNews(state).label, /Trick Session gold/);
  set('clock_repair', 5);
  assert.ok(repairNews(state));
  assert.equal(townNews(state), null);
  set('shift_chapter', 13);
  assert.match(townNews(state).label, /412/);
  set('shift_bell');
  assert.match(townNews(state).label, /bell/);
});

test('a single earned salute waits through dialogue and cover, with one wave in reply', () => {
  const { g, people, advance, list, plates, said, set } = shift();
  set('gate_g12');
  g.npcs.speaker = { x: -16, z: -5 };
  advance(.5);
  g.plateFns[0]();
  assert.deepEqual(plates, []);
  g.npcs.speaker = null;
  g.physics.raycast = () => ({ dist: 1 });
  advance(.5);
  assert.ok(list.every(a => !a.acknowledgement));
  g.physics.raycast = () => null;
  advance(1);
  const salutes = list.filter(a => a.acknowledgement);
  assert.equal(salutes.length, 1);
  assert.equal(salutes[0].pose.action, 'wave');
  assert.match(salutes[0].doing, /gate/);
  advance(10);
  assert.ok(list.every(a => !a.acknowledgement));
  assert.equal(people.answerWave().length, 1);
  advance(.8);
  assert.equal(list.filter(a => a.pose.action === 'wave').length, 1);
  assert.deepEqual(said, []);
});

test('guards retain their HP, targets and kills, and a reload never lands a hit', () => {
  const { g, people, drops, list, advance } = shift();
  const a = list.find(a => a.kind === 'crossbow');
  g.player.pos.set(a.x - 8, 0, a.z);
  advance(.1);
  const guard = { pos: new Vector3(a.x + 1, 0, a.z), hp: 5, alive: true, flash: 0, center(v) { v.copy(this.pos); } };
  drops.ev = { x: a.x + 7, z: a.z, guards: [guard], phase: 'guarded' };
  people.depart(a, { act: 'crate', x: a.x, z: a.z, dur: 90, yaw: Math.PI / 2, label: 'watch' }, true);
  g.combat.target = guard;
  advance(.25);
  assert.equal(a.target, null);
  g.combat.target = null;
  a.combo = 2;
  advance(.3);
  assert.equal(a.target, guard);
  assert.equal(guard.flash, 0);
  advance(1);
  assert.ok(guard.flash > 0);
  assert.equal(guard.hp, 5);
  g.player.pos.copy(guard.pos);
  advance(.1);
  assert.equal(a.target, null);
});

test('no invisible opponent, recycled corpse, or extra combat clutter', () => {
  const { g, list, advance, people, plates } = shift();
  const a = list.find(a => a.act === 'hunt');
  g.player.pos.set(a.x + 4, 0, a.z);
  advance(.15);
  const f = a.foe;
  assert.ok(f.rig);
  f.st = 'dead'; f.t = 1.3;
  advance(.6);
  assert.equal(f.rig, null);
  assert.equal(a.pose.drawn, false);
  assert.equal(a.pose.action, null);
  advance(.2);
  assert.equal(f.rig, null);
  g.combat.aiming = true;
  advance(.1);
  assert.equal(a.lod, -1);
  g.plateFns[0]();
  assert.deepEqual(plates, []);
  people.stationAt(-12, -8, 0, 'idle', 'test', 40, a.def.id);
  assert.equal(a.foe, null);
  assert.equal(a.act, 'move');
});

test('all six districts have separated sparring marks with space to step back', () => {
  assert.equal(field.CLEARINGS.length, 7);
  for (let band = 1; band <= 6; band++) {
    assert.ok(field.CLEARINGS[band].length > 0);
    for (const [x, z, dx, dz] of field.CLEARINGS[band]) for (let t = -3; t <= 8; t++) {
      const u = x + t * dx / 8, v = z + t * dz / 8;
      assert.equal(layout.bandAt(u, v)?.id, band);
      assert.ok(!field.forbidden(u, v));
      assert.ok(layout.roadDist(u, v) >= 2);
    }
  }
});

test('seeded day, night and storms replay, reserve distinct places and stay under caps', () => {
  function run(options) {
    const { g, people, list, advance } = shift(options);
    if (options.weather === 'storm') {
      assert.ok(list.some(a => a.doing.startsWith('waiting out')));
      g.env.weather = 'clear';
    }
    for (let i = 0; i < 80; i++) {
      const eye = list[i % list.length];
      g.player.pos.set(eye.x + 3, 0, eye.z);
      advance(.5);
      assert.ok(list.filter(a => a.lod === 0).length <= 2);
      assert.ok(list.filter(a => a.lod >= 0).length <= 7);
      assert.ok(people.liveFoes <= 2);
      assert.equal(new Set(list.map(a => [a.goal.x, a.goal.z].join(','))).size, list.length);
    }
    assert.ok(list.every(a => !a.doing.includes('waiting out')));
    return list.map(a => [a.act, a.x, a.z, a.doing]);
  }
  for (const setting of [{}, { night: true, playTime: 307 }, { weather: 'storm', playTime: 1200 }]) {
    assert.deepEqual(run(setting), run(setting));
  }
});

test('the shared lesson changes with relief and then turns west for the restored clock', () => {
  const { g, set, pip, hollis, advance } = shift();
  g.player.pos.set(-12, 0, -10);
  g.player.controllable = false;
  set('shift_chapter', 8);
  advance(5.5);
  assert.ok(Math.sin(pip.yaw) > .8);
  assert.match(pip.doing, /relief/);
  set('shift_chapter', 13);
  set('shift_bell');
  advance(1.5);
  assert.ok(Math.sin(pip.yaw) < -.8);
  assert.match(hollis.doing, /clock/);
  advance(6);
  assert.ok(hollis.pose.nod > 0);
  assert.ok(pip.pose.nod > hollis.pose.nod);
  assert.doesNotMatch(hollis.doing, /boot/);
});

test('the arch has opposing lanes and a closed band gate has no visible travellers', () => {
  const { g, people, set, pip } = shift();
  const out = people.path(-19, -7, 68, 201);
  const back = people.path(68, 201, -19, -7);
  assert.equal(out.find(([x]) => x === 10)[1], -1.55);
  assert.equal(back.find(([x]) => x === 10)[1], 1.55);
  assert.ok(out.some(([x, z]) => x === 64 && z === 139.5));
  pip.act = 'move';
  const gate = layout.BAND_GATES[0];
  pip.x = gate.x; pip.z = gate.z;
  g.player.pos.set(gate.x, 0, gate.z - 5);
  assert.ok(people.hiddenByPlace(pip));
  set('gate_' + gate.id);
  assert.equal(people.hiddenByPlace(pip), false);
});

test('a short interruption breaks both sides of the pairing and a new PB gets a single reaction', () => {
  const { people, pip, hollis, list, advance, state } = shift();
  advance(1);
  people.stationAt(-42, -4, 0, 'idle', 'watching the lamp', 10, 'pip');
  assert.equal(hollis.partner, null);
  assert.equal(pip.partner, null);
  state.d.pbs.hover_score = 30000;
  state.events.emit('course', { id: 'hover', pb: false });
  advance(.1);
  assert.equal(hollis.acknowledgement, null);
  state.events.emit('course', { id: 'hover', pb: true });
  advance(1);
  assert.equal(list.filter(a => a.acknowledgement).length, 1);
  assert.match(hollis.doing, /Trick Session gold/);
  assert.equal(hollis.pose.action, 'cheer');
});

test('the theft leaves the crate visible between camera control and the first free step', () => {
  const { g, advance, pip, hollis } = shift();
  g.player.pos.set(-30, 0, 6);
  pip.x = -31; pip.z = 7.6;
  hollis.x = -31; hollis.z = 4;
  advance(.05);
  assert.ok(pip.lod >= 0 && hollis.lod >= 0);
  g.hooks.storyScene = () => 'theft';
  advance(.05);
  assert.equal(pip.lod, -1);
  assert.ok(hollis.lod >= 0);
  g.hooks.storyScene = () => null;
  advance(.05);
  assert.ok(pip.lod >= 0);
});

test('the two opening films leave the lesson and the courier gesture for play', () => {
  const { g, advance, state, pip, people } = shift();
  g.cameraRig.cine = {};
  advance(13);
  assert.equal(pip.t, 0);
  g.cameraRig.cine = null;
  state.d.quests.q_welcome = { state: 'active' };
  const mite = new Group();
  mite.name = 'relief-mite';
  mite.position.set(-9, 0, 2.2);
  g.scene.add(mite);
  advance(.1);
  g.cameraRig.cine = {};
  advance(8);
  assert.equal(people.witness, null);
  g.cameraRig.cine = null;
  advance(1.5);
  assert.equal(people.witness.pose.action, 'point');
  assert.ok(pip.t < 2);
});

test('a drop gets at most two separate flanks, one departure call and no stale claims on expiry', () => {
  const { g, advance, drops, list, said, people } = shift();
  g.player.pos.set(35, 0, 40);
  drops.ev = { x: 42, z: 40, band: layout.BANDS[0], phase: 'inbound', guards: [], eta: 10 };
  drops.on.emit('start', drops.ev);
  drops.ev.phase = 'guarded';
  drops.on.emit('land', drops.ev);
  const helpers = list.filter(a => a.goal.act === 'crate');
  assert.equal(helpers.length, 2);
  const [left, right] = helpers.map(a => a.goal);
  assert.ok(Math.hypot(left.x - right.x, left.z - right.z) >= 5);
  for (const a of helpers) {
    assert.ok(Math.hypot(a.goal.x - 42, a.goal.z - 40) > 6.9);
    assert.equal(a.foe, null);
    assert.equal(a.partner, null);
  }
  assert.deepEqual(said, ['crate_go']);
  advance(1);
  drops.ev.phase = 'expired';
  drops.on.emit('expire', drops.ev);
  assert.equal(people.crateTake.size, 0);
  assert.ok(list.every(a => a.goal.act !== 'crate'));
});

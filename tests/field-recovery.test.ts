// Real quest log, field controllers, traffic receipts, colliders and save reader.
// A reload throws away all controllers and transient quest memory.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from './built-world';

let g: any, runner: any, events: any, state: any, jobs: any;
before(async () => {
  const world = await buildGame();
  g = world.game;
  g.sfx = g.haptic = () => {};
  g.input.moveX = g.input.moveY = 0;
  state = world.mod.state;
  jobs = (await load('/src/data/quests-field.ts')).FIELD_BY_ID;
  runner = g.field.runner;
  events = g.living.events;
});
after(close);

function unload() {
  g.interior = 'vault';
  runner.update(0);
  g.interior = null;
  runner.mem = {};
  events.ev = null;
  events.stage.clear();
  g.mobs.clear();
}
beforeEach(() => {
  unload();
  localStorage.clear();
  g.player.dead = false;
  g.player.controllable = true;
  g.state.d = state.freshSave();
  g.state.d.level = 18;
  g.state.setFlag('left_town');
  g.env.hour = 12;
});
function start(id: string, ...progress: number[]) {
  g.state.d.quests[id] = { state: 'active', prog: jobs[id].steps.map((_: unknown, i: number) => progress[i] ?? 0) };
  runner.update(0);
}
function reload() {
  g.state.save();
  unload();
  g.state.d = state.State.load();
  assert.equal(g.state.d.v, 3);
  events.restore();
  runner.update(0);
}
const ctl = (id: string, index = 0) => runner.live.get(id + ':' + index).ctl;
const progress = (id = 'b6_drop') => g.state.d.quests[id].prog;
const item = (id: string) => g.interact.list.find((it: any) => it.id === id);
function place(x: number, z: number) {
  g.player.pos.set(x, g.terrain.h(x, z) + .08, z);
}
function use(id: string) {
  const it = item(id);
  assert.ok(it?.enabled(), id + ' enabled');
  place(it.pos.x, it.pos.z);
  assert.ok(g.player.pos.distanceTo(it.pos) < it.radius, id + ' within reach');
  it.onUse();
  return it;
}
function tick(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    g.time += 1 / 30;
    runner.update(1 / 30);
    events.update(1 / 30, 1 / 30);
  }
}
function land(band = 6, [x, z] = band === 6 ? [55, -173] : [23, 37]) {
  const drop = { x, z, y: g.terrain.h(x, z), band, id: g.cratefall.placeLanded(x, z, 150), eta: 1 };
  events.begin(drop);
  const e = events.ev;
  e.variant = 'normal';
  e.trapArmed = false;
  events.landed(drop);
  runner.update(0);
  return e;
}
const call = 'fq_b6_drop_call';
const cells = [0, 1, 2].map(i => 'fq_b6_drop_cell' + i);
const remaining = () => cells.filter(id => item(id)?.enabled());
function signal() {
  start('b6_drop');
  const button = use(call);
  assert.equal(button.enabled(), false);
  return land();
}
function defeat(m: any) {
  m.state = 'idle';
  m.takeDot(m.maxHp * 2, 0xffffff);
}
function release() {
  const e = events.ev;
  place(e.x + 2.6, e.z);
  tick(.3);
  for (const m of [...e.guards]) defeat(m);
  tick(.1);
  assert.equal(e.phase, 'clear');
  const it = item('cratefall_open');
  assert.ok(it.enabled() && g.player.pos.distanceTo(it.pos) < it.radius);
  it.onUse();
  tick(1.95);
  assert.equal(e.phase, 'revealing');
}

test('cell #3 first, new traffic id on reload, foreign signals, death and dawn retain the exact spill', () => {
  const e = signal();
  runner.update(19);
  for (const id of cells) {
    const { x, z } = item(id).pos;
    assert.equal(g.ground.check(x, g.terrain.h(x, z) + .08, z), 'ok');
  }
  const third = use(cells[2]);
  third.onUse();
  assert.deepEqual(progress(), [1, 1, 0]);
  assert.equal(state.State.load().field.drop.mask, 4);
  reload();
  assert.notEqual(events.ev.id, e.id);
  assert.equal(events.ev.serial, e.serial);
  const a = g.state.d.field.drop;
  assert.equal(a.left, 56);
  assert.deepEqual(remaining(), cells.slice(0, 2));
  const alien = { ...events.ev, serial: 'another-delivery' };
  for (const event of ['land', 'open', 'expire']) events.on.emit(event, alien);
  g.env.hour = 23;
  g.combat.die();
  assert.ok(g.player.dead);
  runner.update(20);
  assert.equal(a.left, 56);
  assert.equal(a.phase, 'landed');
  assert.deepEqual(remaining(), []);
  g.combat.respawn();
  assert.ok(!g.player.dead);
  g.env.hour = 6;
  runner.update(1);
  assert.equal(a.left, 55);
  use(cells[1]);
  reload();
  assert.deepEqual(remaining(), [cells[0]]);
  use(cells[0]);
  runner.update(0);
  assert.deepEqual(progress(), [1, 3, 0]);
  assert.equal(ctl('b6_drop', 2).target().x, e.x);
  reload();
  events.on.emit('open', alien);
  runner.update(0);
  assert.deepEqual(progress(), [1, 3, 0]);
  release();
  tick(2.5);
  assert.equal(g.quests.status('b6_drop'), 'ready');
  assert.equal(g.state.flag('evt_cratefall'), 1);
  assert.ok(g.quests.turnIn('b6_drop'));
  reload();
  assert.equal(g.quests.turnIn('b6_drop'), false);
  assert.equal(g.state.d.field.drop, undefined);
});

for (const order of ['012', '021', '102', '120', '201', '210']) {
  test('pickup order ' + [...order].map(i => Number(i) + 1).join(' → ') + ' survives a reload after each grab', () => {
    const { serial } = signal();
    let mask = 0;
    for (const index of order) {
      const k = Number(index);
      runner.update(1);
      const left = g.state.d.field.drop.left;
      const stale = use(cells[k]);
      mask |= 1 << k;
      reload();
      stale.onUse();
      const a = g.state.d.field.drop;
      assert.equal(a.mask, mask);
      assert.equal(a.left, left);
      assert.equal(a.serial, serial);
      assert.deepEqual(remaining(), cells.filter((_, i) => !(mask & (1 << i))));
      assert.deepEqual(progress(), [1, 3 - remaining().length, 0]);
    }
    assert.equal(ctl('b6_drop', 2).target().label, 'Supply drop');
    release(); tick(2.5);
    assert.equal(g.state.flag('evt_cratefall'), 1);
    assert.equal(g.quests.status('b6_drop'), 'ready');
  });
}

test('a spill by the pylons stays visible, points at the nearest cell and keeps its last pickup on reload', () => {
  start('b6_drop');
  use(call);
  // The unadjusted first cell at this real landing fell behind switchgear.
  land(6, [60.063417028186024, -170.11086861995722]);
  const spots = cells.map(id => item(id).pos.clone());
  for (const { x, z } of spots) {
    assert.equal(g.ground.check(x, g.terrain.h(x, z) + .08, z), 'ok');
    for (const p of g.dressing.ctx.info.pylons) assert.ok(Math.hypot(p.x - x, p.z - z) > 2.8);
    place(x, z);
    assert.deepEqual(ctl('b6_drop', 1).target(), { x, z, label: 'Power cell' });
  }
  const mesh = () => g.scene.getObjectByName('drop-zone-cells');
  assert.equal(mesh().count, 3);
  use(cells[1]);
  assert.equal(mesh().count, 2);
  use(cells[0]);
  assert.equal(mesh().count, 1);
  reload();
  assert.deepEqual(remaining(), [cells[2]]);
  assert.deepEqual(item(cells[2]).pos, spots[2]);
  assert.equal(mesh().count, 1);
  use(cells[2]);
  assert.equal(mesh().count, 0);
  runner.update(0);
  assert.equal(mesh(), undefined);
});

test('open before the last cell, quit during reveal, then again after payment, finish once without a crate', () => {
  signal();
  use(cells[1]); use(cells[0]);
  release();
  const saved = localStorage.getItem(events.key);
  assert.ok(JSON.parse(saved!).due);
  reload();
  assert.equal(events.ev.phase, 'revealing');
  g.state.d.xp = g.state.xpNext - 1;
  let nested = '';
  const off = g.state.events.on('levelUp', () => {
    g.state.save();
    nested = state.State.load().field.drop.phase;
  });
  try { tick(2.5); } finally { off(); }
  assert.equal(nested, 'opened');
  assert.equal(g.state.flag('evt_cratefall'), 1);
  assert.equal(state.State.load().field.drop.phase, 'opened');
  const cash = g.state.d.scrip;
  localStorage.setItem(events.key, saved!);
  reload();
  assert.equal(events.ev, null);
  assert.deepEqual(remaining(), [cells[2]]);
  land(1);
  assert.deepEqual(progress(), [1, 2, 0]);
  use(cells[2]);
  runner.update(0);
  assert.equal(g.quests.status('b6_drop'), 'ready');
  assert.equal(g.state.flag('evt_cratefall'), 1);
  assert.equal(g.state.d.scrip, cash);
});

test('only a board signal can mark a live Arc Field crate, even at the exact same pad', () => {
  start('b6_drop');
  use(call);
  land(1);
  assert.deepEqual(progress(), [0, 0, 0]);
  assert.equal(item(call).enabled(), false);
  const original = land();
  assert.deepEqual(progress(), [0, 0, 0]);
  use(call); runner.update(0);
  use(cells[2]);
  const other = land();
  assert.notEqual(other.serial, original.serial);
  runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  assert.equal(remaining().length, 0);
  assert.ok(item(call).enabled());
  assert.equal(g.state.flag('evt_cratefall'), 0);
});

test('burnout, expiry, lost inbound and lost receipt all lead to a free explicit retry', () => {
  const cash = g.state.d.scrip;
  signal();
  const stale = use(cells[2]);
  runner.update(75);
  stale.onUse();
  runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  assert.equal(runner.busy(), null);
  assert.match(item(call).label, /free/);
  use(call); runner.update(0);
  assert.deepEqual(remaining(), cells);
  events.expire();
  runner.update(0); runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  use(call);
  events.begin({ x: 55, z: -173, y: 0, band: 6, id: 333, eta: 30 });
  runner.update(0);
  assert.deepEqual(progress(), [1, 0, 0]);
  reload(); runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  use(call); land(); use(cells[0]); use(cells[1]); use(cells[2]);
  localStorage.removeItem(events.key);
  reload(); runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  assert.ok(item(call).enabled());
  assert.equal(g.state.d.scrip, cash);
});

test('legacy V2 count without cell identities, old drop receipt and damaged attempts never guess pickups', () => {
  const original = land();
  const old = JSON.parse(localStorage.getItem(events.key));
  delete old.serial;
  localStorage.setItem(events.key, JSON.stringify(old));
  g.state.d.quests.b6_drop = { state: 'active', prog: [1, 1, 0] };
  const legacy = JSON.stringify({ ...g.state.d, v: 2, field: { daily: { paid: { '1:kind': 1 } } } });
  unload();
  localStorage.setItem(state.V2_KEY, legacy);
  g.state.d = state.State.load();
  events.restore();
  assert.ok(events.ev.serial && events.ev.serial !== original.serial);
  runner.update(0); runner.update(0);
  assert.deepEqual(progress(), [0, 0, 0]);
  assert.equal(g.state.d.field.jobs.paid['1:kind'], 1);
  assert.equal(localStorage.getItem(state.V2_KEY), legacy);
  for (const damage of [{ mask: 1.5 }, { mask: 3 }, { left: -1 }, { left: 76 }, { world: 'old' }, { phase: 'bad' }, { phase: 'opened' }]) {
    use(call); runner.update(0); use(cells[2]);
    Object.assign(g.state.d.field.drop, damage);
    reload(); runner.update(0);
    assert.deepEqual(progress(), [0, 0, 0]);
    assert.ok(item(call).enabled());
  }
});

test('every field objective has a target after a reload, including open ground outside empty elite posts', () => {
  for (const q of Object.values(jobs) as any[]) {
    const p: number[] = [];
    q.steps.forEach((s: any, i: number) => {
      unload();
      g.state.d.quests = {};
      if (s.t === 'drop' && i > 0) return; // Requires a matching live receipt, tested above.
      const post = g.mobs.elites.find((e: any) => e.def.id === (s.elite ?? s.id))?.def;
      if (post) place(post.x, post.z);
      start(q.id, ...p);
      reload();
      const target = ctl(q.id, i).target();
      assert.ok(target && Number.isFinite(target.x) && Number.isFinite(target.z), q.id + ':' + i);
      if (post && s.t !== 'photo') {
        assert.ok(Math.hypot(target.x - post.x, target.z - post.z) > 16, q.id + ' outside spawn exclusion');
        assert.equal(g.ground.check(target.x, g.terrain.h(target.x, target.z) + .08, target.z), 'ok');
      }
      p.push(q.objectives[i].n);
    });
  }
});

test('escaped and removed rares release travel, resume their clock and retry at the final sign', () => {
  for (const id of ['b3_glass', 'b6_blackout']) {
    const { at, name, time } = jobs[id].steps[1];
    const find = () => g.mobs.list.find((m: any) => m.alive && m.name === name);
    place(...at);
    start(id, 3);
    runner.update(time - 6);
    assert.ok(find() && runner.busy());
    place(-25, 0); runner.update(5);
    assert.equal(runner.busy(), null);
    g.mobs.clear(); runner.update(1);
    assert.equal(runner.busy(), null);
    place(...at); runner.update(1);
    assert.ok(find());
    reload();
    runner.update(5); runner.update(0);
    assert.equal(find(), undefined);
    assert.equal(progress(id)[0], 2);
    use('fq_' + id + '_sign2');
    runner.update(.1);
    defeat(find());
    assert.equal(progress(id)[1], 1);
    assert.equal(runner.busy(), null);
    unload();
    g.state.d.quests = {};
  }
});

test('travel clearing a defence wave cannot count as victory, death and retries leave one wave', () => {
  for (const id of ['b2_union', 'b5_echo']) {
    const i = id === 'b2_union' ? 0 : 1;
    const def = 'fq_' + id + '_def';
    const active = () => g.mobs.list.filter((m: any) => m.alive);
    start(id, ...(i ? [3, 2] : [2]));
    use(def); runner.update(3);
    assert.equal(active().length, 3);
    place(-25, 0); g.mobs.clear(); runner.update(.1);
    assert.equal(progress(id)[i], 2);
    assert.equal(runner.busy(), null);
    use(def); runner.update(3);
    g.state.events.emit('playerDeath', {}); runner.update(.1);
    assert.equal(active().length, 0);
    reload();
    use(def); runner.update(3);
    assert.equal(active().length, 3);
    for (const m of active()) defeat(m);
    runner.update(.1);
    assert.equal(progress(id)[i], 3);
    unload(); g.state.d.quests = {};
  }
});

test('both escorts keep a reached quarter through death and reload, then finish with no stacked ambush', () => {
  for (const id of ['b2_freight', 'b5_reel']) {
    const go = 'fq_' + id + '_go';
    start(id);
    const { x, z } = use(go).pos;
    const follow = () => {
      const t = ctl(id).target();
      place(t.x, t.z); runner.update(.1);
    };
    for (let i = 0; i < 120 && !g.mobs.list.length; i++) follow();
    assert.equal(g.mobs.list.length, 2);
    g.state.events.emit('playerDeath', {}); runner.update(.1);
    assert.equal(g.mobs.list.length, 0);
    const checkpoint = ctl(id).target();
    assert.ok(Math.hypot(checkpoint.x - x, checkpoint.z - z) > 6);
    reload();
    assert.deepEqual(ctl(id).target(), checkpoint);
    use(go);
    place(-20, 0); runner.update(.1);
    assert.equal(runner.busy(), null);
    use(go);
    for (let i = 0; i < 400 && !progress(id)[0]; i++) {
      follow();
      for (const m of g.mobs.list) if (m.alive) defeat(m);
    }
    assert.equal(progress(id)[0], 1);
    unload(); g.state.d.quests = {};
  }
});

test('stake order survives at 1/3 and 2/3, wrong stakes still reset and a new reading works', () => {
  for (const id of ['b3_north', 'b5_echo']) {
    const s = jobs[id].steps[0];
    const read = () => {
      place(...s.lamp);
      for (let i = 0; i < 55; i++) runner.update(.1);
    };
    const next = () => {
      const t = ctl(id).target();
      const i = s.stakes.findIndex(([x,z]: number[]) => t.x === x && t.z === z);
      assert.ok(i >= 0);
      return i;
    };
    const stake = (i: number) => use('fq_' + id + '_stake' + i);
    start(id);
    read(); stake(next());
    stake((next() + 1) % 3);
    assert.equal(progress(id)[0], 0);
    read();
    for (let i = 0; i < 3; i++) {
      const wanted = next();
      reload();
      assert.equal(next(), wanted);
      assert.equal(progress(id)[0], i);
      stake(wanted);
    }
    assert.equal(progress(id)[0], 3);
    unload(); g.state.d.quests = {};
  }
});

test('breaker lamps and heat persist, including the last throw before overload', () => {
  for (const id of ['b4_cold', 'b6_blackout']) {
    const step = id === 'b4_cold' ? 0 : 2;
    const key = id + ':' + step;
    g.state.d.field = { pts: { [key]: [1, 0, 1, 3] } };
    start(id, ...(step ? [3, 1] : []));
    use('fq_' + id + '_brk0');
    reload();
    assert.deepEqual(g.state.d.field.pts[key], [0, 1, 1, 4]);
    use('fq_' + id + '_brk0');
    assert.equal(g.state.d.field.pts[key][3], 0);
    assert.equal(g.mobs.list.length, 2);
    unload(); g.state.d.quests = {};
  }
});

test('Calibration requires two different riveters and a finishing weak shot can kill Prime', () => {
  const hit = (m: any, weak: string) => {
    m.state = 'idle';
    const damage = g.combat.strikeTarget(m, .02, { source: 'rifle', weak, shot: true });
    assert.ok(damage > 0);
  };
  start('b5_calib');
  const riveter = () => g.mobs.spawn('riveter', { level: 13, x: 206, z: -100 });
  const a = riveter(), b = riveter();
  hit(a, 'DRUM'); hit(b, 'EYE');
  assert.equal(progress('b5_calib')[0], 0);
  hit(a, 'EYE');
  hit(a, 'DRUM'); hit(a, 'EYE');
  assert.equal(progress('b5_calib')[0], 1);
  hit(b, 'DRUM'); hit(b, 'EYE');
  assert.equal(progress('b5_calib')[0], 2);
  start('b3_level');
  const slot = g.mobs.elites.find((e: any) => e.def.id === 'plumb_prime');
  const prime = () => slot.mob = g.mobs.spawn(slot.def.kind, { ...slot.def, elite: slot.def });
  const first = prime();
  first.hp = 1; hit(first, 'LENS');
  runner.update(.1);
  assert.deepEqual(progress('b3_level'), [0, 0]);
  const second = prime();
  hit(second, 'LENS');
  runner.update(.1);
  assert.deepEqual(progress('b3_level'), [1, 0]);
  second.hp = 1; hit(second, 'BUBBLE');
  assert.equal(second.alive, false);
  reload();
  assert.deepEqual(progress('b3_level'), [2, 1]);
});

test('mounted and foot runs never award partial gates and remain restartable after failure', t => {
  const mount = g.hooks.mountState;
  t.after(() => { g.hooks.mountState = mount; });
  for (const id of ['b4_hot', 'b6_charge']) {
    const s = jobs[id].steps[0], horse = s.mode === 'horse';
    const go = 'fq_' + id + '_run';
    g.hooks.mountState = () => horse ? 'horse' : 'none';
    place(-20, 0); start(id); use(go);
    place(...s.gates[0]); runner.update(.1);
    reload();
    assert.equal(progress(id)[0], 0);
    assert.equal(runner.busy(), null);
    use(go); runner.update(s.time);
    assert.equal(progress(id)[0], 0);
    assert.equal(runner.busy(), null);
    use(go);
    for (const gate of s.gates) { place(...gate); runner.update(.1); }
    assert.equal(progress(id)[0], 1);
    unload(); g.state.d.quests = {};
  }
});

test('a roll across ordinary and quest burrows stays clear of camera walls at chest height', () => {
  const origin=g.player.pos.clone(), up=origin.clone().set(0,1,0);
  // The last sample is a distinct decorative nest behind the shoring.
  for (const [x,z] of [...jobs.b1_lid.steps[0].pts, [36.56,-37.61]]) {
    for (let i=-5;i<=5;i++) for (let j=-5;j<=5;j++) {
      const u=x+i*.2, v=z+j*.2;
      origin.set(u,g.terrain.h(u,v)+.32,v);
      assert.equal(g.chunks.camOcc.wall(origin,up,1.46),null,`camera wall at ${u}, ${v}`);
    }
  }
});

test('Lid on It fits one cover per saved charge, including a quiet retreat or a reset', async () => {
  const { BurrowLids }=await load('/src/world/dressing/back-burrow.ts');
  const lids=g.systems.find((s:any)=>s instanceof BurrowLids);
  assert.ok(lids,'outposts register the covers');
  const check=(i:number,closed:boolean) => {
    place(...jobs.b1_lid.steps[0].pts[i]);
    const old=JSON.stringify(g.state.d);
    lids.update();
    assert.equal(!!g.scene.getObjectByName('Sealed burrow '+(i+1))?.visible,closed,'lid '+i);
    assert.equal(JSON.stringify(g.state.d),old,'drawing a lid never writes quest progress');
  };
  check(2,false);
  start('b1_lid');
  use('fq_b1_lid_dev2'); runner.update(1);
  place(72,32); runner.update(2.7); check(2,false);
  use('fq_b1_lid_dev2'); runner.update(2.7); check(2,true);
  reload(); check(2,true); check(0,false); check(1,false);
  use('fq_b1_lid_dev0'); runner.update(1);
  g.state.events.emit('playerDeath',{});
  runner.update(1); check(2,false); check(0,false);
  for(const i of [1,2,0]) {
    use('fq_b1_lid_dev'+i); runner.update(2.7); check(i,true);
  }
  reload(); check(2,true); check(0,true); check(1,true);
  g.state.d.quests.b1_lid.state='done';
  delete g.state.d.field.pts['b1_lid:0'];
  check(1,true);
  g.interior='vault'; check(1,false);
  g.interior=null; check(1,true);
});

test('burrow identity survives reload, a death cancels a channel, and a time card still hands off to the elite', () => {
  start('b1_lid');
  use('fq_b1_lid_dev2'); runner.update(2.7);
  reload();
  assert.equal(item('fq_b1_lid_dev2').enabled(), false);
  assert.ok(item('fq_b1_lid_dev0').enabled());
  use('fq_b1_lid_dev0');
  runner.update(2);
  g.state.events.emit('playerDeath', {});
  runner.update(1);
  assert.equal(runner.busy(), null);
  assert.equal(progress('b1_lid')[0], 0);
  for (const k of [2, 1, 0]) { use('fq_b1_lid_dev' + k); runner.update(2.7); }
  assert.equal(progress('b1_lid')[0], 3);
  start('b4_shift');
  use('fq_b4_shift_use0');
  reload();
  assert.equal(item('fq_b4_shift_use0'), undefined);
  assert.match(ctl('b4_shift', 1).target().label, /Slag/);
});

test('a busy or unanswered signal releases the ordinary board and never attaches a later flight', () => {
  start('b6_drop');
  use(call);
  runner.update(69);
  assert.ok(item(call).enabled());
  land();
  assert.deepEqual(progress(), [0, 0, 0]);
  events.ev.phase = 'revealing';
  assert.equal(item(call).enabled(), false);
  assert.ok(item('board_b6').enabled());
});

test('stale open or pickup counters without a signal cannot complete the next delivery', () => {
  start('b6_drop', 0, 3, 1);
  assert.deepEqual(progress(), [0, 0, 0]);
  use(call); land();
  assert.deepEqual(progress(), [1, 0, 0]);
  assert.deepEqual(remaining(), cells);
});

test('a malformed legacy field extension cannot strand a job or erase a board receipt', () => {
  g.state.d.field = { posts: {}, pts: { 'b1_lid:0': 'oops' }, jobs: { paid: { '1:kind': 1 } } };
  start('b1_lid', 1);
  reload();
  assert.ok(ctl('b1_lid').target());
  assert.ok(g.field.boards.jobs(1).find((j: any) => j.key === '1:kind').paid);
  assert.equal(g.field.boards.claim('1:kind'), false);
  assert.equal(g.field.travel.unlocked('b2'), false);
});

test('partial numbers in a damaged save cannot lock the board or index fractional signs, waves or burrows', () => {
  const d = g.state.d;
  d.field = { pts: { 'b1_lid:0': [2, 1] } };
  for (const id of ['b1_lid', 'b3_glass', 'b2_union', 'b6_drop']) {
    d.quests[id] = { state: 'active', prog: [id === 'b6_drop' ? .5 : 1.5] };
  }
  reload();
  assert.ok(item(call).enabled());
  assert.equal(progress()[0], 0);
  assert.equal(progress('b1_lid')[0], 1);
  assert.deepEqual(g.state.d.field.pts['b1_lid:0'], [2]);
  assert.ok(ctl('b3_glass').target());
  use('fq_b3_glass_sign1');
  assert.equal(progress('b3_glass')[0], 2);
  use('fq_b2_union_def');
  runner.update(3);
  assert.equal(progress('b2_union')[0], 1);
  assert.ok(g.mobs.list.some((m: any) => m.alive));
});

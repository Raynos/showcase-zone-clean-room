import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import type { FieldRunner } from '../src/systems/objectives/runner';
import { buildGame, close, load } from './built-world';

after(close);

// Use the shipped guide callbacks, quest order, outdoor slots and terrain.
// Place the combatants explicitly so the same pull is tested on every run.
test('guide handoffs for named machines and the Vault', async t => {
  const { game: g, mod } = await buildGame();
  const { Guide } = await load<typeof import('../src/systems/guide')>('/src/systems/guide.ts');
  const { bearing, markerRange, navigation, pin, routeLook } = await load<typeof import('../src/systems/navigation')>('/src/systems/navigation.ts');
  const { RELIEF, QUEST_BY_ID } = await load<typeof import('../src/data/quests')>('/src/data/quests.ts');
  const guide = g.systems.find(s => s instanceof Guide)!;
  const { runner } = (g as typeof g & { field: { runner: FieldRunner } }).field;
  const nav = navigation(g), poi = g.pois.find(p => p.id === 'quest_target')!;
  const p = g.player.pos, st = g.state;
  const place = (x: number, z: number) => p.set(x, g.terrain.h(x,z), z);
  function tick(dt = 1/60) {
    guide.update(dt,dt);
    return nav.trail!;
  }
  function seed(id: string) {
    g.mobs.clear();
    st.d = mod.state.freshSave();
    const q = QUEST_BY_ID[id], slot = g.mobs.elites.find(s => s.def.id === RELIEF[id])!;
    const e = slot.def, k = q.objectives.findIndex(o => o.on === 'kill:' + e.id);
    st.d.level = q.level;
    st.d.quests[id] = { state: 'active', prog: q.objectives.map((o,i) => i < k ? o.n : 0) };
    g.quests.track(id);
    place(e.x - 12, e.z);
    const spawn = () => {
      const m = slot.mob = g.mobs.spawn(e.kind, { ...e, elite: e, aggro: true, noLoot: true });
      m.state = 'chase';
      m.pos.x -= 10;
      return m;
    };
    return { e, slot, spawn, m: spawn() };
  }
  function check(at: { x:number; z:number }, direct = false) {
    const { goal, next, points } = tick();
    const xy = (a: typeof at) => [a.x,a.z];
    assert.deepEqual(xy(goal),xy(at),goal.label);
    assert.deepEqual(xy(points.at(-1)!),xy(at));
    assert.deepEqual(xy(poi),xy(at));
    if (direct) assert.deepEqual(xy(next),xy(at));
  }

  await t.test('the Route button can face the next story speaker between paid jobs', () => {
    const { hud }=g, was=g.player.controllable;
    try {
      st.d=mod.state.freshSave();
      Object.assign(g,{hud:{}});
      g.player.controllable=true;
      place(-39.7,5.2); tick(.26);
      const handoff=(who:string) => {
        const path=tick(.26);
        assert.equal(path.goal.label,g.npcName(who));
        assert.equal(routeLook(g),path.next,who);
        assert.equal(g.quests.tracked,null);
        assert.equal(nav.pin,null);
      };
      handoff('quest1');
      st.d.quests.q_welcome={state:'done',prog:[1,1]};
      place(51,-3);
      handoff('quest_b1');
      st.d.quests.q_411={state:'done',prog:[1]};
      for(const level of [2,3]) {
        st.d.level=level;
        place(67,-13.5);
        handoff('quest1');
      }
      pin(g,{x:55,z:-4,label:'West of Tally'});
      assert.equal(tick().goal.label,'West of Tally');
      pin(g,null);
      st.d.quests.q_range={state:'active',prog:[0]};
      g.quests.track('q_range');
      assert.notEqual(tick().goal.label,g.npcName('quest1'));
    } finally {
      Object.assign(g,{hud}); g.player.controllable=was;
      st.d=mod.state.freshSave(); pin(g,null);
    }
  });

  for (const [job,kind,band] of [
    ['q_welcome','mite',1], ['q_docks','pallet',2], ['q_heights','drone',3], ['q_row','riveter',5],
  ] as const) await t.test(job + ' measures the attacking guard, not its post', () => {
    g.mobs.clear();
    st.d = mod.state.freshSave();
    const q = QUEST_BY_ID[job];
    st.d.level=q.level;
    st.d.quests[job]={state:'active',prog:q.objectives.map(o=>o.on.startsWith('kill:') ? 0 : o.n)};
    if(job==='q_welcome') st.setFlag('shift_trail');
    g.quests.track(job);
    const camp=g.mobs.camps.find(c=>c.def.kind===kind && c.def.band===band && !c.def.night)!;
    const {x,z,lo} = camp.def;
    place(x-13,z);
    const guard = g.mobs.spawn(kind,{camp,slot:0,x:x-11,z,level:lo,aggro:true,noLoot:true});
    camp.slots[0].mob = guard;
    guard.state='chase';
    const other = g.mobs.spawn(kind,{x:x-12,z,level:lo,aggro:true,noLoot:true});
    other.state='chase';
    g.combat.target=other;
    const t = tick(.26);
    assert.equal(markerRange(p,t.goal,t.next,false),2);
    check(guard.pos);
    assert.equal(nav.fighter,true,'Center stays with the quest fighter');
    guard.pos.x-=.75;
    check(guard.pos);
    guard.aggro=false; guard.state='return';
    tick(.26);
    check(camp.def);
    assert.equal(nav.fighter,false,'the marker is back at the post');
    guard.aggro=true; guard.state='chase';
    tick(.26); check(guard.pos);
    pin(g,{x:x-9,z,label:'My pin'});
    check({x:x-9,z});
    pin(g,null);
    guard.alive=false; other.alive=false;
    g.combat.target=null;
    tick(.26);
    assert.notEqual(nav.trail?.goal.x,guard.pos.x);
  });

  await t.test('Big Pallet beside the boat is 2 m away even when the post is 27 m away', () => {
    const { m } = seed('q_bigpallet');
    place(81,165);
    m.pos.x = 83;
    g.combat.target = g.mobs.spawn('pallet', {level:5,x:82,z:165});
    const { goal, next } = tick();
    assert.equal(markerRange(p,goal,next,false),2);
    assert.equal(goal.label,'Big Pallet');
    // A ram can cross Rook before the next route search.
    for (const dx of [1.7,1.3,.6,-.3,-1.1,-2]) {
      m.pos.x = p.x + dx;
      check(m.pos,true);
    }
    g.combat.target = null;
  });

  // Record the live guide's writes in place of the headless DOM.
  function display() {
    const screen = Object.create(guide);
    screen.game = Object.assign(Object.create(g), { hud: {
      inFight: true, viewWidth:852, viewHeight:393, dockGuide: () => true,
      freeBand: () => ({ x0:220, x1:670, y0:64, y1:210 }),
    } });
    const classes = new Set<string>();
    screen.mark = { style:{}, classList:{
      toggle() {}, add(k:string) { classes.add(k); }, remove(k:string) { classes.delete(k); },
    } };
    screen.arrow = { style:{} };
    screen.dist = {};
    return { screen, classes };
  }

  await t.test('the combat arrow faces Gatecrasher even when a walking corner leads away', () => {
    const { m } = seed('q_gatecrasher');
    const { screen, classes } = display();
    for (const d of [3.7,1.35]) {
      m.pos.x = p.x + d;
      tick();
      screen.target = { x:p.x-5, z:p.z-3, label:'Path' };
      screen.present([]);
      assert.ok(classes.has('on'));
      assert.equal(screen.dist.textContent,'Gatecrasher · ' + Math.round(d) + ' m');
      assert.equal(screen.arrow.style.transform,'rotate(' + bearing(p,m.pos,g.cameraRig.yaw) + 'rad)');
    }
  });

  for (const id of Object.keys(RELIEF)) await t.test(id + ' follows a pull, return and kill handoff', () => {
    const { m, e } = seed(id);
    check(m.pos);
    if (id === 'q_gatecrasher') assert.equal(poi.label,'Gatecrasher · south gate');
    m.aggro = false;
    m.state = 'return';
    m.pos.x += 1;
    check(m.pos);
    m.alive = false;
    st.events.emit('kill', { id:e.id, kind:e.kind, level:e.level, variant:e.variant, name:e.name });
    const station = id === 'q_prime' ? 'shift_lens' : id === 'q_foreman' ? 'shift_tag' : '';
    const dest = station ? g.interact.list.find(i => i.id === station)!.pos :
      g.town.npcs.find((n: { id:string }) => n.id === QUEST_BY_ID[id].giver);
    check(dest);
  });

  const { retryApproach } = await load<typeof import('../src/world/spots')>('/src/world/spots.ts');
  for (const id of Object.keys(RELIEF)) await t.test(id + ' leaves room to respawn a missing gate machine', () => {
    const {e, slot, spawn} = seed(id);
    g.mobs.clear();
    slot.respawn = 0;
    const road = retryApproach(e)!;
    assert.ok(Math.hypot(road.x - e.x, road.z - e.z) > 16);
    place(e.x, e.z);
    tick(.26);
    check(e); // allow a normal queued spawn to arrive
    for (const dx of [0,16,17]) {
      place(e.x - dx,e.z);
      tick(.26);
      check(road);
      assert.match(poi.label,/Step back/);
      assert.equal(nav.fighter,false);
      assert.equal(slot.mob,null);
    }
    place(road.x,road.z);
    slot.respawn = 9999;
    tick(.26);
    check(road);
    const m = spawn();
    check(m.pos);
    assert.equal(nav.fighter,true);
    assert.doesNotMatch(poi.label,/Step back/);
  });

  await t.test('a retreat across the pickup radius keeps only the same machine in view', () => {
    const { m, e, spawn } = seed('q_gatecrasher');
    place(m.pos.x-36,m.pos.z); check(e);
    place(m.pos.x-33,m.pos.z); check(m.pos);
    m.aggro = false;
    for (const gap of [35,34,36,39]) {
      place(m.pos.x-gap,m.pos.z);
      tick(.26);
      check(m.pos);
    }
    place(m.pos.x-41,m.pos.z); check(e);
    place(m.pos.x-36,m.pos.z); check(e);
    place(m.pos.x-30,m.pos.z); check(m.pos);
    g.mobs.remove(m);
    const next = spawn();
    place(next.pos.x-36,next.pos.z); check(e);
  });

  await t.test('losing, hiding or replacing the machine clears its old position immediately', () => {
    const { m, e, slot, spawn } = seed('q_bigpallet');
    check(m.pos);
    for (const field of ['targetable','alive'] as const) {
      m[field] = false; check(e);
      m[field] = true; check(m.pos);
    }
    m.rig.root.visible = false; check(e);
    m.rig.root.visible = true; check(m.pos);
    m.fakeDead = true; check(e);
    m.fakeDead = false; check(m.pos);
    m.state = 'spawn'; check(e);
    m.state = 'idle'; check(m.pos);
    m.floor = 3; check(e);
    m.floor = null; check(m.pos);
    g.mobs.sealed = true; check(e);
    g.mobs.sealed = false; check(m.pos);
    g.travelling = true; check(e);
    g.travelling = false; check(m.pos);
    g.player.dead = true; check(e);
    g.player.dead = false; check(m.pos);
    place(m.pos.x-70,m.pos.z); check(e);
    place(m.pos.x-4,m.pos.z); check(m.pos);
    g.mobs.remove(m);
    check(e);
    assert.equal(slot.respawn,e.respawn);
    const replacement = spawn();
    replacement.pos.z += 2;
    check(replacement.pos);
    const chosen = {x:75,z:145,label:'Map pin'};
    pin(g,chosen); check(chosen);
    pin(g,null); check(replacement.pos);
    g.mobs.clear();
    check(e);
  });

  await t.test('a new save load and a side job cannot inherit live coordinates', () => {
    const { m, e, spawn } = seed('q_bigpallet');
    st.setFlag('shift_hob');
    st.setFlag('shift_wedge');
    check(m.pos);
    st.save();
    g.mobs.clear();
    st.d = mod.state.State.load()!;
    nav.refresh!();
    check(e);
    const next = spawn();
    next.pos.z -= 4;
    check(next.pos);
    for (const [id,kind] of [['q_docks','pallet'],['q_salvage','mite']]) {
      st.d.quests[id] = { state:'active', prog:[0] };
      g.quests.track(id);
      const { goal } = tick();
      assert.ok(g.mobs.camps.some(({def}) => def.kind === kind && def.x === goal.x && def.z === goal.z));
      const camp = { ...goal };
      next.pos.x += 2;
      check(camp);
      g.quests.track('q_bigpallet');
      check(next.pos);
    }
  });

  await t.test('the dock transfer owns the wedge until the drive finishes', async () => {
    const { LastShift } = await load('/src/systems/last-shift.ts');
    const shift = g.systems.find(s => s instanceof LastShift)!;
    const { m } = seed('q_bigpallet');
    const wedge = g.interact.list.find(i => i.id === 'shift_wedge')!;
    st.d.quests.q_bigpallet.prog = [1,0,0];
    place(wedge.pos.x,wedge.pos.z);
    m.pos.x = p.x + 9;
    check(wedge.pos);
    wedge.onUse();
    check(wedge.pos);
    assert.equal((nav.trail!.goal as { mapOnly?:boolean }).mapOnly,true);
    shift.update(2,2);
    tick(.26);
    check(m.pos);
  });

  for (const [main, repeat] of [['q_gatecrasher','b1_lid'], ['q_bigpallet','b2_union']]) {
    await t.test(repeat + ' keeps its own wait spot and tracks the next stand-in', () => {
      const { e, m, spawn } = seed(main);
      check(m.pos);
      st.d.quests[main].state = 'done';
      st.d.quests[repeat] = { state:'active', prog:[3,0] };
      st.setFlag('shift_relieved_' + e.id);
      g.quests.track(repeat);
      g.mobs.remove(m);
      runner.update(0);
      const { goal } = tick();
      assert.equal(goal.label,'Wait here for ' + e.name);
      assert.ok(Math.hypot(goal.x-e.x,goal.z-e.z) > 16);
      assert.ok(g.quests.abandon(repeat));
      runner.update(0);
      st.d.quests[repeat] = { state:'active', prog:[3,0] };
      g.quests.track(repeat);
      const standIn = spawn();
      standIn.pos.x += 4;
      runner.update(0);
      check(standIn.pos);
    });
  }

  await t.test('a Vault retry takes over the marker and hands it straight to the next jump', () => {
    const vault = (g as any).vault;
    g.mobs.clear();
    g.interior = 'vault';
    vault.reset();
    vault.stage = 'ascent';
    g.player.controllable = g.player.grounded = true;
    const { screen, classes } = display();
    p.set(207.2,-65.77,-32.94);
    vault.ascent.update();
    p.set(207.2,-69.97,-32.94);
    nav.refresh!();
    assert.equal(tick().next.label,'West steps');
    screen.present([]);
    assert.ok(classes.has('on'));
    g.interact.update();
    assert.equal(g.interact.current?.id,'vault_retry');
    screen.present([]);
    assert.ok(!classes.has('on'),'no competing direction under the lift');
    g.input.press('interact');
    g.interact.update();
    g.input.release('interact');
    assert.equal(tick().next.label,'Gallery lift');
    g.interact.update();
    screen.present([]);
    assert.ok(classes.has('on'));
    assert.match(screen.dist.textContent,/^Gallery lift/);
  });
});

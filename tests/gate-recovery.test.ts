import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { buildGame, close, load } from './built-world';

after(close);

test('first two gate defeats · road, optional rematch and the actual supply counter', async t => {
  Object.assign(globalThis, { innerWidth: 852, innerHeight: 393 });
  const { game: g, mod } = await buildGame();
  const { shopPanel } = await load('/src/ui/panels/shop.ts');
  const { REPAIR_KIT_PRICE: price } = await load('/src/data/items.ts');
  const { player: p, combat: c, mobs: ai, state: st, gateRecovery: recovery } = g;
  const slots = ai.elites, camps = ai.camps;
  const dt = 1/30;
  const prompt = () => g.interact.list.find(i => i.id === 'gate_rematch');
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) {
      g.time += dt;
      p.update(dt);
      c.update(dt,dt);
      recovery.update(dt);
      ai.update(dt);
      g.physics.step(dt);
      g.interact.update();
      g.input.endFrame();
    }
  };
  function fight(id: string, gun = false) {
    ai.clear();
    ai.camps = [];
    ai.inCombat = 0;
    c.resetForTest();
    c.checkpoint = null;
    g.time += 10;
    st.d = mod.state.freshSave();
    st.d.playTime = 20;
    if (gun) { st.d.weapons.push('trainer_bow'); st.d.loadout[0] = 'trainer_bow'; }
    st.d.level = 5;
    st.d.inv = {};
    st.d.scrip = price;
    const big = id === 'big_pallet';
    const job = big ? 'q_bigpallet' : 'q_gatecrasher';
    if (big) Object.assign(st.d.flags, { shift_hob: 1, shift_wedge: 1 });
    st.d.quests[job] = { state: 'active', prog: big ? [1,1,0] : [0] };
    st.d.track = job;
    const slot = slots.find(s => s.def.id === id)!, e = slot.def;
    slot.respawn = 0;
    ai.elites = [slot];
    const owner = slot.mob = ai.spawn(e.kind, { ...e, elite: e, aggro: true });
    owner.hp = 1;
    p.teleport(e.x, g.terrain.h(e.x,e.z), e.z, 0);
    p.invuln = 0;
    owner.atk = owner.attacks.find(a => a.id === (big ? 'ram' : 'pounce'))!;
    st.d.hp = 1;
    return { owner, slot, job, e };
  }
  function lethal(m: ReturnType<typeof fight>['owner']) {
    c.hurtPlayer(50,m.pos,2,m);
    assert.ok(p.dead);
  }
  function stand() {
    tick(101);
    g.input.press('interact');
    tick(2);
    assert.ok(!p.dead);
    assert.equal(g.input.pressed('interact'), false);
    g.input.release('interact');
    tick(8);
    assert.ok(prompt()?.enabled?.(), 'ready once on solid ground');
    assert.equal(g.interact.current, prompt());
  }
  let answer: string | null, choices: any[], shop: any, calls = 0;
  g.panels = {
    choose: async (_title: string, _line: string, opts: unknown[]) => { calls++; choices = opts; return answer; },
    open: (id: string, arg: unknown) => { assert.equal(id, 'shop'); shop = arg; },
  };
  const use = async (choice: string | null) => {
    const before = calls;
    answer = choice;
    g.input.press('interact');
    g.interact.update();
    g.input.release('interact');
    await Promise.resolve();
    assert.equal(calls, before+1);
  };

  for (const id of ['gatecrasher','big_pallet']) await t.test(id, async () => {
    const big = id === 'big_pallet';
    const { owner, slot, job, e } = fight(id);
    const initial = structuredClone(st.d.quests[job]);
    const child = ai.spawn('mite', { level: 2, x: e.x+2, z: e.z });
    child.summoner = owner;
    lethal(owner);
    const r = recovery.report!;
    assert.equal(r.name,e.name);
    assert.match(r.opening,big ? /skid/ : /three larvae/);
    assert.match(c.lastDefeat.at(-1)!.avoid,big ? /sideways/ : /landing ring/);
    assert.equal(r.count, '0 kits');
    assert.equal(prompt(), undefined);
    stand();
    assert.ok(!child.alive && !owner.alive);
    assert.equal(st.d.hp,st.maxHp);
    const mark = p.pos.clone();
    const fresh = slot.mob!;
    assert.ok(fresh.alive && fresh !== owner && fresh.hp === fresh.maxHp);
    assert.ok(mark.distanceTo(fresh.home) > 16);
    assert.equal(g.ground.check(mark.x,mark.y,mark.z),'ok');
    await use(null);
    assert.equal(fresh.aggro, false);
    assert.match(choices![0].title,/Free/);
    assert.match(choices![1].sub,new RegExp(price + ' scrip'));
    assert.equal(st.d.scrip,price);
    await use('kits');
    assert.deepEqual(shop,{ tab: 'supplies', from: big ? 'vend_b2' : 'vend_b1' });
    assert.equal(st.count('kit'),0);
    assert.equal(st.d.scrip,price);
    let accept = false;
    const view = shopPanel.make({
      game: g, body: document.createElement('div'), setTitle() {}, setTabs() {}, confirm: async () => accept,
    }, shop);
    view.act('supply','kit'); await Promise.resolve();
    assert.equal(st.count('kit'),0);
    assert.equal(st.d.scrip,price);
    accept = true;
    view.act('supply','kit'); view.act('supply','kit'); await Promise.resolve();
    view.dispose();
    assert.equal(st.count('kit'),1);
    assert.equal(st.d.scrip,0);
    const save = mod.state.State.load()!;
    assert.equal(save.v,3);
    assert.equal(save.inv.kit,1);
    assert.deepEqual(save.quests[job],initial);
    assert.equal(save.track,job);

    // A new wall can close the road while the choice is up.
    const wall = g.physics.addBox(mark.x+5*Math.sin(p.yaw),1,mark.z+5*Math.cos(p.yaw),2,3,2);
    g.physics.step(dt);
    await use('retry');
    assert.deepEqual(p.pos,mark);
    assert.ok(prompt() && !fresh.aggro);
    g.physics.remove(wall);
    g.physics.step(dt);
    const camp = camps.find(k => k.def.band === (big ? 2 : 1))!;
    const add = ai.spawn('mite', { level: 2, x: e.x-5, z: e.z-5, camp });
    add.state = 'idle';
    const stale = prompt()!;
    await use('retry');
    assert.equal(prompt(), undefined);
    assert.ok(fresh.aggro && fresh.hp === fresh.maxHp);
    assert.ok(p.pos.distanceTo(fresh.home) < 12);
    assert.equal(g.ground.check(p.pos.x,p.pos.y,p.pos.z),'ok');
    assert.equal(p.invuln,0);
    assert.equal(c.graceT,0);
    tick(2);
    assert.ok(ai.namedFight && !add.aggro && add.alive);
    assert.equal(ai.list.filter(m => m.elite === e).length,1);
    assert.equal(c.graceT,0);
    const n = calls;
    stale.onUse();
    assert.equal(calls,n);
    assert.equal(st.d.xp,0);
    assert.equal(st.d.scrip,0);
    assert.equal(st.count('kit'),1);
    assert.equal(st.flag('gate_'+e.gate),0);
    assert.deepEqual(st.d.quests[job],initial);
  });

  await t.test('idle, walk through patrols, then face a live boss with no renewed shelter', () => {
    const { owner,slot } = fight('big_pallet');
    lethal(owner); stand(); tick(135);
    assert.ok(c.graceT>0 && !slot.mob?.aggro);
    const mark = p.pos.clone();
    const camp = camps.find(k => k.def.band === 2)!;
    const add = ai.spawn('pallet',{ level: 5, x: mark.x+6, z: mark.z-4, camp });
    add.state = 'idle';
    g.input.moveY = 1;
    for (let i=0;i<100 && !slot.mob!.aggro;i++) {
      tick();
      assert.ok(!add.aggro, 'no interception on the way back');
    }
    g.input.moveY = 0;
    assert.ok(slot.mob!.aggro);
    assert.equal(prompt(),undefined);
    assert.equal(c.graceT,0);
    p.teleport(mark.x,mark.y,mark.z);
    tick();
    assert.equal(prompt(),undefined);
  });

  await t.test('a stale answer after retreat cannot pull the hero back or open supplies', async () => {
    const { owner } = fight('gatecrasher');
    lethal(owner); stand();
    answer = 'retry';
    prompt()!.onUse();
    p.teleport(69, g.terrain.h(69,43),43);
    tick();
    await Promise.resolve();
    assert.ok(p.pos.z < 45 && !prompt());
    assert.equal(st.d.scrip,price);
  });

  await t.test('a late victory, an unfinished rescue and a bystander all use ordinary recovery', () => {
    for (const reason of ['late','rescue','nearby']) {
      const { owner,job } = fight('big_pallet',true);
      if (reason === 'rescue') st.d.flags.shift_wedge = 0;
      if (reason === 'nearby') owner.aggro = false;
      lethal(owner);
      if (reason === 'late') {
        assert.match(recovery.report!.opening,/fire/);
        st.d.quests[job].prog[2] = 1;
        ai.remove(owner);
      }
      assert.equal(recovery.report,undefined);
      c['respawn']();
      assert.equal(prompt(),undefined);
      assert.equal(st.d.scrip,price);
      if (reason === 'late') assert.equal(g.quests.status(job),'ready');
      else assert.ok(owner.alive);
    }
  });
});

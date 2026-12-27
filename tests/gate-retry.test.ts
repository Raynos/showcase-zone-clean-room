import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { buildGame, close, load } from './built-world';

after(close);

test('a failed gate fight earns a sheltered approach on its own side of the lock', async t => {
  Object.assign(globalThis, {innerWidth:852, innerHeight:393});
  const {game, mod} = await buildGame();
  const g:any = game, ai = g.mobs, p = g.player, st = g.state, c = g.combat;
  const { RELIEF, QUEST_BY_ID } = await load<typeof import('../src/data/quests')>('/src/data/quests.ts');
  const slots = ai.elites, dt=1/30;
  const setup = (id: string) => {
    ai.clear(); ai.camps=[]; ai.spawnQueue=[]; ai.attackers.clear();
    c.resetForTest(); c.checkpoint=null; g.interior=null;
    const slot = slots.find((e:any)=>e.def.id===RELIEF[id]), e = slot.def;
    slot.respawn=0;
    ai.elites=[slot];
    const q=QUEST_BY_ID[id], ki=q.objectives.findIndex(o=>o.on==='kill:'+e.id);
    delete st.d.flags['gate_'+e.gate];
    const prog = q.objectives.map((o,i) => {
      if (i>=ki) return 0;
      st.d.flags[o.on.slice(5)] = o.n;
      return o.n;
    });
    st.d.quests[id]={state:'active',prog};
    const owner=slot.mob=ai.spawn(e.kind, {...e,elite:e,aggro:true,noLoot:true});
    owner.hp=10;
    p.teleport(e.x,g.terrain.h(e.x,e.z),e.z,0);
    st.d.hp=0;
    return { owner, slot, e, prog };
  };

  for (const id of Object.keys(RELIEF)) await t.test(id, () => {
    const {owner,slot,e,prog} = setup(id);
    const before = {xp:st.d.xp,scrip:st.d.scrip,prog:[...prog]};
    c.die(); c.respawn();
    const at=mod.spots.retryApproach(e)!;
    assert.ok(at);
    const d=Math.hypot(p.pos.x-e.x,p.pos.z-e.z);
    assert.ok(d>16 && d<26,'beyond exclusion, within a short run');
    assert.equal(g.ground.check(at.x,g.terrain.h(at.x,at.z)+.2,at.z),'ok');
    assert.ok(Math.hypot(p.pos.x-at.x,p.pos.z-at.z)<.01,'no fallback placement');
    assert.ok(Math.abs(p.yaw-at.yaw)<.01,'ready to face the machine');
    assert.equal(st.d.hp,st.maxHp);
    assert.equal(st.d.energy,st.maxEnergy);
    assert.equal(owner.alive,false);
    assert.equal(slot.respawn,0);
    assert.deepEqual({xp:st.d.xp,scrip:st.d.scrip,prog},before);
    assert.equal(st.flag('gate_'+e.gate),0);
    for(let i=0;i<180;i++) { c.update(dt,dt); ai.update(dt); }
    assert.ok(c.graceT>0 && !slot.mob?.aggro,'safe to check equipment');
    assert.ok(slot.mob?.alive && slot.mob.hp===slot.mob.maxHp,'normal scan returned one whole machine');
    assert.equal(ai.list.length,1);
    p.teleport(at.x+Math.sin(at.yaw)*4,p.pos.y,at.z+Math.cos(at.yaw)*4,at.yaw);
    for(let i=0;i<20;i++) c.update(dt,dt);
    assert.ok(c.graceT<=0,'moving out ends the one-use reprieve');
  });
  for (const reason of ['before rescue','before wedge','nearby fight','far from home','post opened','late kill','checkpoint','night hunt']) {
    await t.test('regular respawn · '+reason, () => {
      const {owner,slot,e} = setup('q_bigpallet');
      switch (reason) {
        case 'before rescue': st.d.flags.shift_hob=0; break;
        case 'before wedge': st.d.flags.shift_wedge=0; break;
        case 'nearby fight': owner.aggro=false; break;
        case 'far from home': p.teleport(e.x-30,0,e.z,0); break;
        case 'post opened': st.d.flags.gate_g23=1; break;
        case 'checkpoint': c.checkpoint={x:-30,y:.1,z:6,yaw:0}; break;
        case 'night hunt': st.d.quests.q_bigpallet.state='done'; break;
      }
      c.die();
      if (reason==='late kill') {
        ai.remove(owner);
        st.d.quests.q_bigpallet.prog[2]=1;
        st.d.flags.gate_g23=1;
      }
      c.respawn();
      assert.equal(c.retrySpot,null);
      if(reason==='late kill') {
        assert.equal(slot.respawn,e.respawn);
        assert.equal(g.quests.status('q_bigpallet'),'ready');
      } else assert.ok(owner.alive,'no reset of a bystander');
    });
  }
});

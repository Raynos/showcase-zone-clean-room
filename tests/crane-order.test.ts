import test from 'node:test';
import assert from 'node:assert/strict';
import { State } from '../src/systems/state';
import { MAX_LEVEL } from '../src/data/balance';
import { ITEMS } from '../src/data/items';
import { BRAKE, craneStop, CraneRun, JAW, SALVAGE, sendLoad, splitLoad } from '../src/systems/crane-order';
import { LoadTest } from '../src/systems/load-test';
import { installStorage } from './fake-storage';

function opened(level=4) {
  installStorage();
  const s=new State();
  s.setFlag('gate_g12'); s.d.level=level;
  return s;
}

test('a missed stop leaves one durable alternative, even across a level change and restart',()=>{
  const s=opened(2);
  assert.equal(craneStop(s),null);
  s.d.level=3; s.setFlag('gate_g12',0);
  assert.equal(craneStop(s),null);
  s.setFlag('gate_g12');
  assert.equal(craneStop(s),BRAKE);
  assert.equal(sendLoad(s,0,false),undefined);
  const cash=s.d.scrip;
  assert.equal(splitLoad(s,0),true);
  assert.equal(splitLoad(s,0),false);
  assert.equal(sendLoad(s,0,true),undefined);
  const live=new State();
  live.d.playTime+=1800;
  live.d.xp=live.xpNext-105;
  let saves=0;
  live.onSave=()=>saves++;
  live.events.on('levelUp',()=>live.save());
  assert.equal(craneStop(live),SALVAGE);
  assert.deepEqual(sendLoad(live,0,false),{scrip:20,xp:860,kit:0});
  assert.equal(saves,1);
  const recovered=new State();
  assert.equal(recovered.d.scrip,cash+20);
  assert.equal(recovered.d.level,4);
  assert.equal(recovered.d.xp,755);
  assert.equal(recovered.flag('haul_sent'),1);
  assert.equal(recovered.flag('haul_sound'),0);
  assert.equal(recovered.flag('haul_fault'),0);
  assert.equal(craneStop(recovered),null);
  recovered.d.playTime+=360;
  assert.equal(sendLoad(recovered,0,false),undefined);
  assert.equal(sendLoad(recovered,0,true),undefined);
  assert.equal(splitLoad(recovered,0),false);
  assert.equal(craneStop(recovered),BRAKE);
});

test('deliveries cover three distinct parts and only replace the right one on the next circuit',()=>{
  let s=opened();
  const kit=s.count('kit'), purse=s.d.scrip;
  assert.deepEqual(sendLoad(s,0,true),{scrip:75,xp:860,kit:1});
  assert.equal(sendLoad(s,0,true),undefined);
  assert.equal(s.count('kit'),kit+1);
  assert.equal(s.d.scrip,purse+75);
  assert.equal(s.flag('haul_sound'),1);
  for (const [order,whole,mask] of [[1,true,3],[2,false,3],[3,false,2],[4,true,2],[5,true,6]] as const) {
    s=new State();
    const next=s.flag('haul_next');
    s.d.playTime=next-.01;
    assert.equal(craneStop(s),null);
    s.d.playTime=next;
    assert.equal(craneStop(s),BRAKE);
    if (!whole) splitLoad(s,order);
    assert.ok(sendLoad(s,order,whole));
    assert.equal(s.flag('haul_sound'),mask);
    assert.equal(s.flag('haul_sent'),order+1);
    assert.equal(sendLoad(s,order,whole),undefined);
  }
  assert.equal(s.count('kit'),kit+2);
});

test('a paid level-five bridge save can reach the survey jobs with the model and one shipment',()=>{
  for (const whole of [true,false]) for (const benchFirst of [true,false]) {
    const s = opened(5);
    s.d.xp = 1820;
    s.d.quests.q_bigpallet = {state:'done',prog:[1,1,1]};
    const bench = new LoadTest();
    bench.set('winch',1); bench.advance(1);
    bench.set('wedge',1); bench.advance(1);
    assert.equal(bench.pull(),'pull'); bench.advance(1);
    if (benchFirst) assert.equal(bench.signOff(s),1270);
    if (!whole) assert.ok(splitLoad(s,0));
    assert.equal(sendLoad(s,0,whole)?.xp,860);
    if (!benchFirst) assert.equal(bench.signOff(s),1270);
    const loaded = new State();
    assert.equal(loaded.d.quests.q_bigpallet.state,'done');
    assert.equal(loaded.d.level,6);
    assert.equal(loaded.d.xp,20);
    assert.equal(bench.signOff(loaded),0);
    assert.equal(sendLoad(loaded,0,whole),undefined);
  }
});

test('the result quotes only earned XP and kits, including stack overflow',()=>{
  const s=opened(MAX_LEVEL);
  s.d.inv.kit=ITEMS.kit.stack;
  const cash=s.d.scrip;
  assert.deepEqual(sendLoad(s,0,true),{xp:0,scrip:75+ITEMS.kit.value,kit:0});
  assert.equal(s.d.scrip,cash+75+ITEMS.kit.value);
  assert.equal(s.count('kit'),ITEMS.kit.stack);
});

test('freight stays between the posts, can pass repeatedly and catches on the displayed stroke',()=>{
  for (const rate of [30,60,120]) for (const gentle of [false,true]) for (let order=0;order<3;order++) {
    let solo=0;
    for (const helper of [false,true]) {
      const s=opened();
      if (helper) s.d.quests.b2_freight={state:'done',prog:[1]};
      s.setFlag('haul_sent',order);
      const c=new CraneRun(s,gentle);
      assert.equal(c.brake(),undefined);
      c.start();
      let visits=0,window=0;
      for (let f=0;f<rate*38;f++) {
        const before=c.aligned;
        c.advance(1/rate);
        if (c.aligned&&!before) visits++;
        const pose=c.pose;
        assert.ok(Math.abs(pose.cart)<2.32);
        assert.ok(Math.abs(pose.cart+pose.swing-c.cargo)<1e-6);
        assert.equal(Math.abs(c.cargo-pose.jaw)<=JAW,c.aligned);
        if (c.aligned&&visits===1) window+=1/rate;
        if (visits===3) break;
      }
      assert.equal(visits,3);
      assert.ok(window>.84);
      if (!helper) solo=window;
      else assert.ok(window>solo*1.4);
      assert.equal(c.brake(),'caught');
      assert.equal(c.brake(),undefined);
      for (let i=0;i<rate;i++) c.advance(1/rate);
      assert.ok(c.resting);
      assert.equal(c.pose.cart,c.target);
      assert.equal(c.pose.lift,0);
      assert.equal(craneStop(s),BRAKE,'a rehearsal is not a delivery');
    }
  }
});

test('an early grab cannot become a delivery while the brake settles',()=>{
  const s=opened(), c=new CraneRun(s,false);
  c.start(); c.advance(30);
  assert.ok(c.cargo < -2, 'a long stall costs at most one displayed step');
  assert.equal(c.brake(),'split');
  c.advance(1.2);
  assert.ok(c.resting && !c.aligned);
  assert.equal(c.brake(),undefined);
  assert.equal(s.flag('haul_fault'),0);
});

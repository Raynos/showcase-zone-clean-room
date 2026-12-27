import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../src/game';
import { CHASE_START, PICKUP, RUN_OUT, chaseHeading, courierLane, inCourierShot } from '../src/systems/courier';
import { navigation, routeLook } from '../src/systems/navigation';

const game = () => ({
  state: { flag: () => 0, d: { quests: { q_welcome: { state: 'active' } } } },
  player: { pos: { x: -33, z: 4 }, controllable: true },
  cameraRig: {}, mobs:{finishers:{}}, combat: { shooter: {} }, quests: { tracked: 'q_welcome' },
}) as unknown as Game;

test('theft lands on the same carrier, clear of the fountain from every approach to Odell', () => {
  const g = game(), p = g.player.pos;
  assert.ok(inCourierShot(PICKUP.x,PICKUP.z));
  assert.ok(inCourierShot(CHASE_START,courierLane(CHASE_START)));
  assert.equal(courierLane(CHASE_START),PICKUP.z);
  assert.equal(CHASE_START,PICKUP.x+RUN_OUT-.77);
  for (let i = 0; i < 360; i++) {
    p.x = -35.6 + 3.3*Math.sin(i*Math.PI/180);
    p.z = 3.6 + 3.3*Math.cos(i*Math.PI/180);
    const yaw = chaseHeading(g)!;
    assert.ok(Math.sin(yaw) > .83, 'the camera hands off toward the east gate');
    const clearance = Math.abs((-22-p.x)*Math.cos(yaw) + p.z*Math.sin(yaw));
    assert.ok(clearance > 6.5, 'a first push misses the stone lip, spouts and buttresses');
  }
  let prior = PICKUP.z;
  for (let x = CHASE_START; x <= 16; x += .1) {
    const z = courierLane(x);
    assert.ok(Math.hypot(x+22,z) > 7.35, 'carrier stays on dry pavement');
    assert.ok(prior-z < .05 && z <= prior);
    prior = z;
  }
  assert.equal(prior,1);
});

test('a loaded, completed or displaced chase leaves the camera alone', () => {
  const g = game();
  assert.equal(chaseHeading({ ...g, interior:'vault' } as Game),undefined);
  g.player.pos.x = 0;
  assert.equal(chaseHeading(g),undefined);
  g.player.pos.x = -34;
  g.state.d.quests.q_welcome!.state='done';
  assert.equal(chaseHeading(g),undefined);
  g.state.d.quests.q_welcome!.state='active';
  g.state.flag = () => 1;
  assert.equal(chaseHeading(g),undefined);
});

test('Route faces the walking turn and yields to encounters, aiming, activities and untracked work', () => {
  const g=game(), nav=navigation(g);
  const next={ x:-22,z:8,label:'Turn' }, goal={ x:22,z:1,label:'412' };
  nav.trail={goal,next,distance:55,points:[],rise:0,blocked:''};
  assert.equal(routeLook(g),next);
  for(const [obj,prop] of [[g,'activeCourse'],[g,'travelling'],[g,'interior'],[g.cameraRig,'cine'],
      [g.mobs,'inCombat'],[g.mobs.finishers!,'offer'],[g.mobs.finishers!,'target'],
      [g.combat,'skiddingRam'],[g.combat,'aiming'],[g.combat.shooter,'ads'],
      [g.player,'dead'],[g.player,'rolling'],[g.player,'mode'],[goal,'aim'],[goal,'mapOnly']] as const){
    Reflect.set(obj,prop,true);
    assert.equal(routeLook(g),null,prop);
    Reflect.deleteProperty(obj,prop);
  }
  Object.assign(g.combat, {inCombat:true,sinceHurt:.1});
  assert.equal(routeLook(g),next,'recent HP loss by itself must not take over Route');
  Reflect.set(g,'bossMob',{alive:true});
  assert.equal(routeLook(g),null);
  Reflect.deleteProperty(g,'bossMob');
  Reflect.set(g.quests,'tracked',null);
  assert.equal(routeLook(g),null);
  nav.pin=goal;
  assert.equal(routeLook(g),next);
  Object.assign(g.player.pos,next);
  assert.equal(routeLook(g),null);
});

test('travel and deliberate release can keep the road through a passing pack', () => {
  const g=game(), nav=navigation(g), next={x:26,z:4,label:'Tally'};
  nav.trail={goal:next,next,distance:59,points:[],rise:0,blocked:''};
  Object.assign(g.mobs,{inCombat:3,campOnly:true});
  Object.assign(g.combat,{stance:'melee',target:{alive:true},inCombat:true});
  const engage={travelling:false,disengaged:false};
  Object.assign(g,{engage});
  assert.equal(routeLook(g),null,'idle in range faces the opponent');
  engage.travelling=true;
  assert.equal(routeLook(g),next,'held walk through a passing pack');
  for (const key of ['busy','targetChosen','counterFraction','aiming']) {
    Reflect.set(g.combat,key,true);
    assert.equal(routeLook(g),null,key);
    Reflect.set(g.combat,key,false);
  }
  g.mobs.campOnly=false;
  assert.equal(routeLook(g),null,'named or event threat present');
  g.mobs.campOnly=true;
  nav.fighter=true;
  assert.equal(routeLook(g),null,'the machine is the objective');
  nav.fighter=false;
  engage.travelling=false;
  assert.equal(routeLook(g),null);
  engage.disengaged=true;
  g.combat.target=null;
  assert.equal(routeLook(g),next,'released the target while stationary');
  g.combat.stance='shooter';
  assert.equal(routeLook(g),null,'keep the sights manual');
});

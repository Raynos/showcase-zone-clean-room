import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { Vector3 } from 'three';
import { ENEMIES } from '../src/data/enemies';
import type { Combat } from '../src/systems/combat';
import { close, load } from './built-world';
import { Mob } from '../src/systems/mobs';

let CombatClass: typeof import('../src/systems/combat').Combat;
before(async () => { CombatClass = (await load('/src/systems/combat.ts')).Combat; });
after(close);

function setup() {
  const player = {pos:new Vector3(25,0,14), grounded:true, controllable:true, rollCd:0};
  const mobs = {game:{player},covered:()=>false,inCombat:1,list:[] as Mob[]};
  const m: Mob = Object.assign(Object.create(Mob.prototype), {
    kind:'mite', def:ENEMIES.mite, camp:{ def:{band:1} }, rig:{root:{visible:true}}, pos:new Vector3(25,0,12),
    atk:ENEMIES.mite.attacks[0], aimPt:player.pos.clone(), announced:.53, yaw:0, status:{attackMul:1},
    state:'windup', stT:0, height:1, scale:1, floor:null, alive:true, targetable:true, aggro:true, mobs,
  });
  mobs.list.push(m);
  const combat: Combat = Object.assign(Object.create(CombatClass.prototype), {game:{player,mobs},enabled:true});
  return {player,mobs,m,combat};
}

test('guard lesson reads the actual bite angle, announced moment and physical cover', () => {
  const {m,player,mobs,combat} = setup();
  assert.equal(combat.guardRoll,false);
  m.stT=.13;
  assert.equal(combat.guardRoll,true);
  m.yaw=Math.PI;
  assert.equal(combat.guardRoll,false);
  m.yaw=0;
  player.pos.z=14.51;
  assert.equal(combat.guardRoll,false);
  player.pos.z=14.49;
  assert.equal(combat.guardRoll,true);
  mobs.covered=()=>true;
  assert.equal(combat.guardRoll,false);
  mobs.covered=()=>false;
  m.stT=.53;
  assert.equal(combat.guardRoll,false);
});

test('pounce teaches on the locked flight and stops immediately when the player clears the mark', () => {
  const {m,player,combat} = setup();
  m.atk=ENEMIES.mite.attacks.find(a=>a.type==='leap')!;
  m.stT=.35;
  assert.equal(combat.guardRoll,false);
  m.state='active'; m.stT=.05;
  assert.equal(combat.guardRoll,true);
  player.pos.x+=2;
  assert.equal(combat.guardRoll,false);
  player.pos.x-=2;
  m.state='recover';
  assert.equal(combat.guardRoll,false);
});

test('a locked roll, shield larvae and protected ground never ask for another press', () => {
  const {m,player,combat} = setup();
  m.stT=.28;
  assert.equal(combat.guardRoll,true);
  player.rollCd=.05;
  assert.equal(combat.guardRoll,false);
  player.rollCd=0; m.summoner=m;
  assert.equal(combat.guardRoll,false);
  m.summoner=null;
  assert.equal(combat.guardRoll,true);
  combat.enabled=false;
  assert.equal(combat.guardRoll,false);
});

test('a roll straight out of a teaching bite earns the answer through its protected beat, only from inside', () => {
  const {m,player,combat,mobs} = setup();
  let answers = 0;
  const from=player.pos.clone();
  player.pos.x+=4;
  Object.assign(mobs.game, { combat, sfx() {} });
  Object.assign(combat,{trackedRoll:true, rollFrom:from, perfectT:0, evaded:()=>answers++});
  Object.assign(player,{rolling:true, invuln:.05, rollT:.37/.52});
  const bite = () => (m as any).onActiveStart(m.atk);
  bite();
  assert.equal(answers,1);
  from.x+=3;
  bite(); assert.equal(answers,1);
  from.x-=3;
  Object.assign(player,{rollT:.43/.52, invuln:2});
  bite(); assert.equal(answers,1, 'respawn grace is not a longer dodge');
  Object.assign(player,{rollT:.37/.52});
  m.camp=null;
  bite(); assert.equal(answers,1,'other fights retain the tighter timing');
  Object.assign(player,{rollT:.2/.52});
  bite(); assert.equal(answers,2);
});

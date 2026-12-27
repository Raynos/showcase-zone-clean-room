import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { broodFrame, finishResult, supplyGuard } from '../src/ui/encounter';
import { readMech } from '../src/ui/mechRead';
import type { Game } from '../src/game';
import type { Mob } from '../src/systems/mobs';

function mite(x: number) {
  return { alive:true, state:'chase', targetable:true, aggro:true, pos:new Vector3(x,0,0) } as Mob;
}

test('the Gatecrasher strip persists through selection, deselection and incidental combat', () => {
  const mother = Object.assign(mite(6), { mech:{kind:'brood'} });
  const larva = Object.assign(mite(4), {summoner:mother}), passerby = mite(2);
  const scene = {
    player:{pos:new Vector3(),dead:false}, mobs:{list:[passerby,mother,larva],inCombat:3},
    combat:{target:larva,safeGround:false},
  } as unknown as Game;
  let pinned: Mob | null = null;
  for (const choice of [larva, mother, passerby, null]) {
    scene.combat.target = choice;
    pinned = broodFrame(scene, pinned);
    assert.equal(pinned, mother);
    assert.equal(scene.combat.target, choice, 'display never takes ownership of the reticle');
  }
  mother.pos.x = 40;
  assert.equal(broodFrame(scene,pinned),null);
  mother.pos.x = 4; mother.state = 'return';
  assert.equal(broodFrame(scene,pinned),null);
  mother.state = 'chase'; scene.player.dead = true;
  assert.equal(broodFrame(scene,pinned),null);
  scene.player.dead = false; Object.assign(scene.combat, {safeGround:true});
  assert.equal(broodFrame(scene,pinned),null);
  Object.assign(scene.combat, {safeGround:false});
  Object.assign(scene, {bossMob:mite(1)});
  assert.equal(broodFrame(scene,pinned),null);
  Object.assign(scene, {bossMob:null});
  mother.alive = false;
  assert.equal(broodFrame(scene,pinned),null);
});

test('a charge teaches the Roll button only until the plate actually breaks', () => {
  const scene = {hud:{touchUi:true}, combat:{canAnswer:()=>false}} as unknown as Game;
  const jack = Object.assign(mite(7), {state:'windup',forkArrival:.33,atk:{type:'charge'},mech:{kind:'ram',tricks:[],trick:()=>null}});
  assert.equal(readMech(scene,jack)?.action, 'dodge');
  Object.assign(jack, {forkArrival:.82});
  assert.equal(readMech(scene,jack)?.action, undefined);
  Object.assign(jack, {forkArrival:null});
  assert.equal(readMech(scene,jack)?.action, undefined);
  Object.assign(scene.combat, {canAnswer:()=>true});
  assert.equal(readMech(scene,jack)?.action, 'attack');
  Object.assign(scene.combat, {stance:'shooter', shooter:{aim:{h:null}}});
  assert.equal(readMech(scene,jack)?.action,'focus');
  scene.combat.shooter.ads = true;
  assert.equal(readMech(scene,jack)?.action, undefined);
  Object.assign(scene.combat, {shooter:{aim:{h:jack}}});
  assert.equal(readMech(scene,jack)?.action, 'fire');
  assert.equal(readMech(scene,jack)?.answer, 'Fire to break the plate');
  Object.assign(jack, {broken:true});
  const answer = readMech(scene,jack);
  assert.equal(answer?.word,'Plate broken');
  assert.equal(answer?.answer,'Strike now');
  assert.equal(answer?.action,undefined);
});

test('the local supply arrow follows an actual remaining guard even while an unrelated mite is selected', () => {
  const p = {x:0,z:0}, a = mite(5), b = mite(-3), other = mite(1);
  assert.equal(supplyGuard([a,b],p,other), b);
  assert.equal(supplyGuard([a,b],p,a), a);
  a.alive = false;
  assert.equal(supplyGuard([a,b],p,a), b);
  b.targetable = false;
  assert.equal(supplyGuard([a,b],p,null), null);
});

test('finisher feedback names the recipient and separates a kill, a punish and a closed opening', () => {
  assert.equal(finishResult('finished','Gatecrasher'), 'Gatecrasher defeated');
  assert.equal(finishResult('punished','Sir Nibbles'), 'Sir Nibbles punished');
  assert.equal(finishResult('expired','Gatecrasher'), 'Gatecrasher · Opening closed');
});

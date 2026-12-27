import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import type { Game } from '../src/game';
import { navigation, trail } from '../src/systems/navigation';
import { RouteMarks, strides } from '../src/systems/route-marks';

function field() {
  const g = {
    player: { pos: new THREE.Vector3(), controllable: true },
    quests: { tracked: 'q_welcome' }, hud: { away: false },
    terrain: { h: () => 0 }, ground: { ground: () => ({ny:1, drop:0}) },
    scene: new THREE.Scene(), cameraRig: {}, combat: { shooter: {} }, mobs:{},
  } as unknown as Game;
  const goal = { x:5, z:25, label:'Tally' }, turn = { x:5, z:0, label:'Path' };
  const path = trail(g,goal,turn,[turn,goal]);
  const nav = navigation(g);
  nav.trail = path;
  let sweeps = 0;
  const walk = { clear: () => { sweeps++; return true; } };
  const turns = new RouteMarks(g,walk);
  const mesh = g.scene.getObjectByName('Route stamps') as THREE.Mesh;
  return {g,path,nav,walk,turns,mesh,queries:() => sweeps};
}

test('the guide lays only the next six arrows and walks each side of a corner', () => {
  const {g,path,walk} = field();
  const marks = strides(g,walk,path);
  assert.equal(marks.length,6);
  assert.deepEqual(marks[0], {x:2.8, y:0, z:0, dx:1, dz:0});
  assert.ok(Math.abs(marks[1].z - .9) < .001);
  for (const at of marks.slice(1)) assert.deepEqual([at.x,at.dx,at.dz],[5,0,1]);
  assert.equal(strides(g,{clear: (_,b) => b.x<5},path).length,1, 'block at the corner itself');
  assert.equal(strides(g,{clear: (_,b) => b.z<3},path).length,2, 'block between stamps');
  path.points[1].lock='g12';
  assert.equal(strides(g,walk,path).length,1,'no arrows behind a closed gate');
});

test('the guide checks support and height even if the walking capsule is clear', () => {
  const {g,path,walk} = field();
  for (const floor of [null,{ny:.3,drop:0},{ny:1,drop:.6}]) {
    g.ground.ground = (_x,_y,z) => z > 0 ? floor : {ny:1, drop:-.03};
    assert.deepEqual(strides(g,walk,path).map(step => step.y),[.03]);
  }
  g.ground.ground=()=>({ny:1,drop:0});
  g.terrain.h=(_x,z)=>z>0 ? 3 : 0;
  assert.equal(strides(g,walk,path).length,1);
});

test('Route stamps stay put as Rook walks, need no further sweeps and fade out once', () => {
  const {g,turns,mesh,queries} = field();
  const {position, color} = mesh.geometry.attributes;
  assert.equal(mesh.visible,false);
  turns.show(false);
  const count = queries(), verts = position.array.slice();
  assert.ok(count > 0 && mesh.visible);
  assert.equal(color.getW(0),0);
  turns.update(.12);
  assert.ok(color.getW(0)>0 && color.getW(color.count-1)===0);
  g.player.pos.x+=1;
  turns.update(.6);
  assert.ok(color.getW(color.count-1)>.9);
  turns.update(3);
  assert.ok(color.getW(0)<.5);
  turns.update(.3);
  assert.equal(mesh.visible,false);
  assert.equal(queries(),count);
  assert.deepEqual(position.array,verts);
});

test('reduced motion shows the whole trail immediately, and losing the route retires it', () => {
  const {g,turns,nav,mesh,path} = field();
  const color = mesh.geometry.attributes.color;
  turns.show(true);
  assert.ok(color.getW(color.count-1)>.9);
  turns.update(3.8);
  assert.ok(mesh.visible && color.getW(0)>.9);
  for (const [obj,key] of [[g.mobs,'inCombat'],[g.combat.shooter,'ads'],[g.hud,'away'],[g.hud,'drillAction'],
        [g.player,'rolling'],[path.goal,'mapOnly'],[g,'travelling'],[g.cameraRig,'cine']] as const) {
    turns.show(true);
    assert.equal(mesh.visible,true,key);
    Reflect.set(obj,key,true);
    turns.update(1/60);
    assert.equal(mesh.visible,false,key);
    turns.show(true);
    assert.equal(mesh.visible,false,key);
    Reflect.set(obj,key,false);
  }
  turns.show(true);
  nav.pin = {...path.goal};
  turns.update(1/60);
  assert.equal(mesh.visible,false,'pin took over with same label');
  turns.show(true);
  assert.equal(mesh.visible,true);
  nav.trail=null;
  turns.update(1/60);
  assert.equal(mesh.visible,false);
});

test('only a clear first stamp on the requested bearing can steer an ongoing run', () => {
  const {turns,walk,g,path}=field();
  assert.equal(turns.show(false),true);
  assert.equal(turns.show(true),true);
  const original = path.next;
  path.next = path.goal;
  assert.equal(turns.show(false),false,'a different map leg is not clearance');
  path.next = original;
  path.points.splice(1,0,{x:0,y:0,z:.15},{x:5,y:0,z:.15});
  assert.equal(turns.show(false),false,'a parallel leg past a small bend is not the requested stride');
  path.points.splice(1,2);
  Reflect.set(g.hud,'away',true);
  assert.equal(turns.show(false),false);
  Reflect.set(g.hud,'away',false);
  walk.clear = () => false;
  assert.equal(turns.show(true),false,'keep the player heading if the initial step is blocked');
});

test('First Day waits for player control and a visible road, shows it once, and leaves Route available', () => {
  const {g,nav,turns,mesh,queries} = field();
  g.started = true;
  g.cameraRig.yaw = Math.PI / 2;
  turns.introduce('chase');
  assert.equal(queries(),0);
  g.cameraRig.yaw = -Math.PI / 2;
  g.paused = true;
  turns.introduce('chase');
  g.paused = false;
  nav.pin = {x:12,z:8,label:'My marker'};
  turns.introduce('chase');
  nav.pin = null;
  Object.assign(g.mobs,{inCombat:true});
  turns.introduce('chase');
  Object.assign(g.mobs,{inCombat:false});
  assert.equal(queries(),0);
  turns.introduce('chase');
  turns.update(.4);
  assert.equal(mesh.visible,true);
  assert.equal(g.cameraRig.yaw,-Math.PI/2);
  const cost = queries();
  assert.ok(cost>0);
  turns.update(4);
  for (let i=0; i<20; i++) turns.introduce('chase');
  assert.equal(queries(),cost);
  assert.equal(mesh.visible,false);
  turns.show(true);
  assert.equal(mesh.visible,true);
  turns.update(4);
  turns.introduce('report');
  assert.equal(mesh.visible,true);
});

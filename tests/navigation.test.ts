import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Game } from '../src/game';
import { Router } from '../src/systems/route';
import { bearing, lookoutRoute, markerRange, navigation, pin, scanPost, trail, vaultRoute } from '../src/systems/navigation';
import { VAULT } from '../src/world/layout';
import { MAIN_QUESTS } from '../src/data/quests';
import { shipment, traceShipment } from '../src/ui/panels/freight';

test('a missed turn changes the arrow and walked route, keeping the named destination range', () => {
  const home = { x: -35.6, z: 3.6, label: 'Odell' };
  const gate = { x: 65, z: 74, label: 'Gatecrasher' };
  const p = { x: 5, z: -4, y: .08 };
  const turn = { x: 0, z: 1, label: 'East Gate' };
  assert.equal(Math.round(markerRange(p, gate, turn, false)), 98);
  assert.equal(markerRange(p, home, turn, false), markerRange(p, home, home, false));
  assert.equal(Math.round(markerRange({x:128,z:74.4,y:150}, home, {x:128,z:74.4,y:159.2,label:'Landing'}, true)), 7);
  const place = {x:0,z:0};
  assert.equal(bearing(place, {x:1,z:0}, 0), Math.PI/2);
  assert.ok(Math.abs(bearing(place, {x:-1,z:0}, Math.PI/2)) < 1e-6);
});

test('Count the Holes keeps one safe lookout until its nest is counted', () => {
  const posts = [[69,-6], [55,-9], [68,-2]];
  let current = scanPost({x:64,z:-13}, posts, [], -1);
  assert.equal(current, 0);
  assert.equal(scanPost({x:55,z:-9}, posts, [], current), current);
  current = scanPost({x:69,z:-6}, posts, [0], current);
  assert.equal(current, 2);
  assert.equal(scanPost({x:68,z:-2}, posts, [0,2], current), 1);
  assert.equal(scanPost({x:68,z:-2}, posts, [0,2,1], current), -1);
});

test('the map shows the first sealed gate, with no fictitious walking distance', () => {
  const open = new Set<string>();
  const router = new Router(k => open.has(k), () => 2);
  const locked = router.nextHop(-30, 6, 74, 110);
  assert.equal(locked.label, 'East Gate');
  assert.equal(locked.path?.find(p => p.lock)?.lock, 'g12');
  assert.ok(locked.left < 250);
  open.add('gate_g12');
  const free = router.nextHop(-30, 6, 74, 110);
  assert.equal(free.path?.some(p => p.lock), false);
  assert.equal(free.left, locked.left);
  assert.deepEqual([free.path!.at(-1)?.x, free.path!.at(-1)?.z], [74, 110]);
});

test('a sealed shortcut gives way to the open route, service gate respects level', () => {
  let level = 9;
  const router = new Router(k => ['gate_g12', 'gate_g23', 'gate_g34'].includes(k), () => level);
  const long = router.nextHop(54, 0, 194, -9);
  assert.equal(long.path?.some(p => p.lock), false);
  assert.ok(long.path!.some(p => p.z > 150));
  level = 10;
  const short = router.nextHop(54, 0, 194, -9);
  assert.equal(short.label, 'Service Gate');
  assert.ok(short.left < long.left);
  assert.equal(short.path?.some(p => p.lock), false);
});

test('interior rise counts ascending segments and revisits at different heights', () => {
  const g = { interior: 'vault', player: { pos: { x: 0, y: 0, z: 0 } } } as Game;
  const steps = [0, 8, 3, 6].map(y => ({ x: 0, z: 0, y: y + 2.2, label: 'Lift' }));
  const path = trail(g, steps[3], steps[0], steps);
  assert.ok(Math.abs(path.distance - 16) < 1e-6);
  assert.ok(Math.abs(path.rise - 11) < 1e-6);
  assert.equal(path.points.length, 5);
});

test('the lookout route distinguishes a walker under the deck from one on it', () => {
  const walk = {
    stations: Array.from({length: 16}, (_, i) => ({ x: i, z: 0, h: .5*i })),
    deck: { x: 16, z: 0, h: 8 },
  };
  const below = lookoutRoute({x: 16, z: 0, y: 0}, walk);
  assert.equal(below.onWalk, false);
  assert.equal(below.steps[0].x, 0);
  const above = lookoutRoute({x: 16, z: 0, y: 8}, walk);
  assert.equal(above.onWalk, true);
  assert.equal(above.steps[0].x, 16);
});

test('vault directions advance with the door, the gallery checkpoint and the exit', () => {
  const vault = { stage: 'logic', reachedGallery: false };
  const pos = { x: VAULT.x, y: VAULT.y, z: 46 };
  const game = { vault, player: { pos } } as unknown as Game;
  assert.equal(vaultRoute(game)[0]?.label, 'Repeat the lights');
  vault.stage = 'combat';
  assert.deepEqual(vaultRoute(game), []);
  vault.stage = 'ascent';
  pos.z = -11;
  assert.equal(vaultRoute(game)[0]?.label, 'West steps');
  pos.z = -31;
  vault.reachedGallery = true;
  assert.equal(vaultRoute(game)[0]?.label, 'Express lift');
  vault.stage = 'done';
  assert.equal(vaultRoute(game)[0]?.label, 'Return to the surface');
});

test('freight follows current work, reveals released cargo and never moves another save’s pin', () => {
  let completed = 0, tracked = '', accepted = false;
  const g = {
    state: { flag: (k: string) => k === 'shift_chapter' ? completed : 0 },
    town: { npcs: [{ id: 'quest1', x: 1, z: 2 }] }, npcName: (id: string) => id,
    quests: {
      status: (id: string) => MAIN_QUESTS.indexOf(id) < completed ? 'done' : accepted ? 'active' : 'available',
      progress: () => [0,0,0,0], track: (id: string) => { tracked = id; },
    },
  } as unknown as Game;
  const other = {} as Game;
  pin(other, { x: -2, z: -2, label: 'Private' });
  traceShipment(g, 0);
  assert.equal(shipment(g, 0).job?.id, 'q_welcome');
  assert.ok(navigation(g).pin);
  accepted = true;
  traceShipment(g, 0);
  assert.equal(tracked, 'q_welcome');
  assert.equal(navigation(g).pin, null);
  assert.equal(navigation(other).pin?.label, 'Private');
  completed = 4;
  assert.equal(shipment(g, 0).job, null);
  assert.equal(shipment(g, 1).job?.id, MAIN_QUESTS[4]);
  completed = 13;
  assert.equal(shipment(g, 2).job, null);
});

// A loose crate that hits the shins can sit below a waist-high spherecast.
test('walking directions clear a low crate, preserve walkable steps and leave space overhead', async () => {
  const { Physics, RAPIER } = await import('../src/core/physics');
  const { WalkingRoute } = await import('../src/systems/route');
  const physics = await Physics.init();
  try {
    const pos = {x:65,y:0,z:105};
    const state = {d:{level:8},flag:()=>1};
    const game = {player:{pos},state,physics,terrain:{h:()=>0},time:1} as unknown as Game;
    const toDock = () => new WalkingRoute(game).next(65,119);
    const block = (bottom:number,top:number) => {
      const c = physics.world.createCollider(RAPIER.ColliderDesc.cuboid(1.6,(top-bottom)/2,.6)
        .setTranslation(65,(bottom+top)/2,111));
      physics.step(.001);
      const detour = toDock().detour;
      physics.world.removeCollider(c,false);
      physics.step(.001);
      return !!detour;
    };
    assert.equal(block(0,.28),false);
    assert.equal(block(0,.53),true);
    assert.equal(block(1.5,2.3),true);
    assert.equal(block(1.85,2.3),false);
    assert.equal(toDock().z,119);
  } finally { physics.world.free(); }
});

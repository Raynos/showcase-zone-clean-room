// The whole world as the browser builds it (tests/built-world.ts): the stamp, every designed spot and
// dungeon checkpoint at the exact height the game puts the hero there, every travel, mount, bench and climb
// exit driven to its end, and teleports that never leave the hero in a solid.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, PerspectiveCamera, Ray, Vector3 } from 'three';
import { buildGame, close, load, type Built } from './built-world';

let W: Built;
before(async () => { W = await buildGame(); });
after(close);

const g = () => W.game as any;

test('the suspended road load leaves the freight lane open and both combatants in view', () => {
  const { scene, terrain, chunks, physics, cameraRig } = W.game;
  const crane = scene.getObjectByName('Pallet Docks road crane')!;
  const { x, y, z } = crane.position;
  const parked = crane.getObjectByName('Parked freight')!;
  parked.updateWorldMatrix(true,false);
  const bottom = new Box3().setFromObject(parked).min.y;
  assert.ok(bottom > y+4.9, 'freight stays clear of a rider over the crest');
  const load = new Box3().setFromCenterAndSize(new Vector3(x,bottom+1.3,z), new Vector3(2.4,2.6,6));
  const foot = new Vector3(x,terrain.h(x,z)+1,z), up = new Vector3(0,1,0);
  assert.equal(chunks.camOcc.sweep(foot,up,1.5,.3), null);
  const lid = chunks.camOcc.sweep(foot,up,6,0);
  assert.ok(lid !== null && Math.abs(lid + foot.y - load.min.y) < .02);
  const Rig = cameraRig.constructor as typeof import('../src/core/camera').CameraRig;
  for (const aspect of [402/874,874/402]) {
    for (const [px,pz,turn,dist] of [[58.12,114,11,3],[59.2,114,11,3],[53.3,120.9,4,4.7],[53.3,122,3,3],[60.8,114,10,4.7]]) {
      const camera = new PerspectiveCamera(), rig = new Rig(camera,physics);
      const yaw = turn * Math.PI / 6;
      rig.occ = chunks.camOcc; rig.setAspect(aspect); rig.snap(yaw,.17);
      const focus = new Vector3(px,terrain.h(px,pz)+1.02,pz);
      const enemy = new Vector3(px-Math.sin(yaw)*dist,0,pz-Math.cos(yaw)*dist);
      enemy.y = terrain.h(enemy.x,enemy.z)+.02;
      for (let i=0; i<36; i++) {
        rig.update(1/30,focus,{ lookX:0,lookY:0,zoom:0,moveHeading:null,speed:0,
          aimTarget:enemy,aimHeight:1.8,meleeDuel:true,danger:true });
        if (i<12) continue;
        for (const pt of [focus,enemy.clone().addScaledVector(up,1.8*.56)]) {
          const ray = new Ray(camera.position, pt.clone().sub(camera.position).normalize());
          const hit = ray.intersectBox(load,new Vector3());
          assert.ok(!hit || hit.distanceTo(ray.origin)>pt.distanceTo(ray.origin), 'line through parked container');
          const projected = pt.clone().project(camera);
          assert.ok(Math.abs(projected.x)<1 && Math.abs(projected.y)<1 && Math.abs(projected.z)<1);
        }
      }
    }
  }
});

test('antenna stays meet their pads on sloping ground in Plumb Heights', async () => {
  const { Geo } = await load<typeof import('../src/gfx/geo')>('/src/gfx/geo.ts');
  const { Ctx, antennaMast } = await load<typeof import('../src/world/dressing/kit')>('/src/world/dressing/kit.ts');
  const { Rng } = await load<typeof import('../src/core/util')>('/src/core/util.ts');
  const c = new Ctx(g());
  for (const yaw of [0, .72, 2.55, 4.1]) {
    const mesh = new Geo(), stays: number[][] = [];
    const beam = mesh.beam.bind(mesh);
    mesh.beam = (a, b, w, d, opt) => {
      stays.push(b);
      return beam(a, b, w, d, opt);
    };
    const x = 146, z = 100, y = c.h(x, z);
    mesh.at(x, y, z, yaw, () => antennaMast(mesh, new Rng(412), c, 13));
    assert.equal(stays.length, 3);
    assert.equal(mesh.colliders.length, 1, 'only the mast blocks movement');
    for (const [dx, dy, dz] of stays) {
      const wx = x + dx * Math.cos(yaw) + dz * Math.sin(yaw);
      const wz = z - dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const floor = c.h(wx, wz);
      const ys: number[] = [];
      for (let k = 0; k < mesh.pos.length; k += 3) {
        if (Math.hypot(mesh.pos[k] - wx, mesh.pos[k + 2] - wz) < .22) ys.push(mesh.pos[k + 1]);
      }
      assert.ok(Math.min(...ys) < floor, 'foot must penetrate the local slope');
      assert.ok(y + dy > floor && Math.max(...ys) > y + dy, 'cable should end inside the exposed part of the pad');
    }
  }
});
/** what is wrong with the hero's spot now ('ok' when nothing), on the surface or in the interior it is in */
const here = () => { const G = g(), p = G.player.pos; return G.ground.check(p.x, p.y, p.z, { surface: !G.interior }); };
/** run the hero's own update (and its mode's) for `secs`, the physics stepped as the frame does */
function play(secs: number, each?: (t: number) => void) {
  const G = g();
  for (let t = 0; t < secs; t += 1 / 60) {
    each?.(t);
    G.movers.update(1 / 60); G.player.update(1 / 60); G.physics.step(1 / 60);
  }
}
/** a travel as game.travel makes it, without the fade: the interior set, the hero put down, onArrive */
function stubTravel() {
  const trips: any[] = [];
  g().travel = async (o: any) => {
    trips.push(o);
    const G = g();
    G.player.setMode(null);
    G.interior = o.interior; G.mobs.outdoor = !o.interior;
    G.player.teleport(o.x, o.y + 0.15, o.z, o.yaw);
    o.onArrive?.();
  };
  return trips;
}

// ---- the stamp

test('the stamp is taken once the world\'s systems have started: every fixed collider but the toggled ones is in it', () => {
  const G = g();
  assert.match(W.stamp, /^[0-9a-f]{16}$/);
  assert.equal(G.worldStampNow(), W.stamp, 'nothing fixed was added after the stamp but toggles');
  // the solids built when the systems start (hover-park obstacles, conveyors, chests, the weighbridge) are fixed
  // colliders that are not toggled: so they are in it. Take one away and the stamp moves.
  const RAPIER = G.physics.world.constructor;
  void RAPIER;
  let solid: any = null;
  G.physics.world.colliders.forEach((c: any) => {
    const t = c.translation();
    // the lock-up puzzle's chest (west/physics.ts, built in start): a 0.66 x 0.4 x 0.44 box at (-165.5, -100)
    if (Math.abs(t.x + 165.5) < 0.01 && Math.abs(t.z + 100) < 0.01 && c.halfExtents?.()?.x > 0.65 && c.halfExtents?.()?.x < 0.67) solid = c;
  });
  assert.ok(solid, 'the lock-up chest is a collider');
  assert.equal(G.physics.toggles.has(solid.handle), false);
  const keep = solid.translation();
  solid.setTranslation({ x: keep.x + 1, y: keep.y, z: keep.z });
  assert.notEqual(G.worldStampNow(), W.stamp, 'a chest built at start is in the stamp');
  solid.setTranslation(keep);
  assert.equal(G.worldStampNow(), W.stamp);
});

test('a finished save and a new one stamp the same world (doors, gates, drops are left out)', async () => {
  const { QUESTS } = await import('../src/data/quests');
  const all = new Proxy({}, { get: (_t, k) => (typeof k === 'string' ? 1 : undefined), has: () => true });
  const done = await buildGame({ save: (d) => {
    d.found = all; d.flags = all; d.level = 30; d.playTime = 9999;
    d.quests = Object.fromEntries(QUESTS.map((q) => [q.id, { state: 'done', prog: [] }]));
  } });
  assert.equal(done.stamp, W.stamp);
  // (the shared build is rebuilt: later tests use a fresh new-game world)
  W = await buildGame();
});

// ---- designed spots, at the height the hero is put there

test('every designed spot is open ground in the built world, as judged and at the height it is put down', () => {
  const G = g(), bad: string[] = [];
  for (const s of W.mod.spots.designedSpots()) {
    const y = s.y ?? G.terrain.h(s.x, s.z);
    // as the respawn judges it (game.openSpot: unmoved), and where combat.respawn puts the feet (+0.2)
    const a = G.ground.check(s.x, y, s.z), b = G.ground.check(s.x, y + 0.2, s.z);
    if (a !== 'ok' || b !== 'ok') bad.push(`${s.id}: ${a}/${b}`);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(G.checkDesignedSpots(), [], 'and the game\'s own boot check agrees');
});

test('a broken robot is reported with its original cause and never becomes a dummy crate', () => {
  const G = g(), factory = G.robotFactory;
  const fault = new Error('missing mesh');
  try {
    G.robotFactory = null;
    assert.throws(() => G.makeRobot('mite', { variant: 'normal' }), /factory.*mite/i);
    G.robotFactory = () => { throw fault; };
    assert.throws(() => G.makeRobot('pallet', { variant: 'elite' }),
      (e: any) => e.cause === fault && /elite pallet/.test(e.message));
  } finally { G.robotFactory = factory; }
});

test('missing boss models leave the entrance usable and the player on this side of the door', async () => {
  const G = g(), late = G.lateAssets, hud = G.hud;
  const before = G.player.pos.clone(), notes: string[] = [];
  let attempts = 0;
  try {
    G.lateAssets = async () => { attempts++; };
    G.hud = { toast: (title: string) => notes.push(title) };
    for (const interior of ['arena', 'vault', 'vault']) {
      await G.travel({interior, x: 0, y: 0, z: 0, yaw: 0, onArrive: () => assert.fail('crossed without boss')});
      assert.equal(G.travelling, false);
      assert.equal(G.interior, null);
      assert.ok(G.player.pos.equals(before));
    }
    assert.equal(attempts, 3);
    assert.deepEqual(notes, ['Arena unavailable','Vault unavailable','Vault unavailable']);
  } finally { G.lateAssets = late; G.hud = hud; }
});

test('every dungeon: its arrival, its checkpoint (where a death respawns) and its way out are open ground at their height', async () => {
  const G = g(), trips = stubTravel(), bad: string[] = [];
  // stubTravel replaces the fade, so fetch the same boss meshes as the real entrance.
  await G.lateAssets();
  for (const name of ['vault', 'arena', 'workings', 'locks']) {
    const d = G[name];
    assert.ok(d?.enter, name + ' started');
    trips.length = 0;
    d.enter();
    const t = trips[0];
    assert.ok(t, name + ' travels in');
    // the hero stands where the trip put it: nothing settled it elsewhere
    if (Math.hypot(G.player.pos.x - t.x, G.player.pos.z - t.z) > 0.01) bad.push(`${name} arrival moved`);
    if (here() !== 'ok') bad.push(`${name} arrival: ${here()}`);
    const cp = G.combat.checkpoint;
    if (!cp) bad.push(name + ': no checkpoint');
    else {
      // combat.respawn: teleport(cp.y + 0.2); player.ts safety net: cp.y + 0.15
      for (const up of [0.15, 0.2]) { const st = G.ground.check(cp.x, cp.y + up, cp.z, { surface: false }); if (st !== 'ok') bad.push(`${name} checkpoint +${up}: ${st}`); }
    }
    trips.length = 0;
    d.leave();
    const out = trips[0];
    assert.ok(out, name + ' travels out');
    if (here() !== 'ok') bad.push(`${name} way out: ${here()}`);
    G.combat.checkpoint = null;
  }
  assert.deepEqual(bad, []);
});

test('every signal-post travel lands on open ground', () => {
  const G = g(), trips = stubTravel(), bad: string[] = [];
  for (const o of W.mod.spots.designedSpots().filter((s) => s.id.startsWith('post:'))) {
    G.player.teleport(o.x, G.terrain.h(o.x, o.z) + 0.15, o.z, o.yaw);
    if (here() !== 'ok') bad.push(`${o.id}: ${here()}`);
  }
  void trips;
  assert.deepEqual(bad, []);
});

// ---- teleports settle

test('a teleport into a solid lands on open ground it can reach; placeUnchecked does not (for tests and tools)', () => {
  const G = g(), pl = G.player;
  // inside the town's first solid big enough to bury the hero
  let solid: any = null;
  G.physics.world.colliders.forEach((c: any) => {
    if (solid || c.shapeType() !== 1 || G.physics.toggles.has(c.handle) || (c.parent() && !c.parent().isFixed())) return;
    const e = c.halfExtents(), t = c.translation();
    if (e.x > 1.2 && e.y > 1.2 && e.z > 1.2 && Math.abs(t.x) < 240 && Math.abs(t.z) < 240 && t.y - e.y < G.terrain.h(t.x, t.z) + 0.3 && t.y + e.y > G.terrain.h(t.x, t.z) + 2.2) solid = c;
  });
  assert.ok(solid, 'a solid to bury the hero in');
  const t = solid.translation(), y = G.terrain.h(t.x, t.z);
  pl.placeUnchecked(t.x, y, t.z);
  assert.notEqual(here(), 'ok', 'placed as given: in the solid');
  pl.teleport(t.x, y, t.z);
  assert.equal(here(), 'ok', 'teleported: on open ground');
  assert.ok(Math.hypot(pl.pos.x - t.x, pl.pos.z - t.z) < 8, 'near');
});

test('Unstuck from the saddle: off the horse and onto open ground', () => {
  const G = g();
  const m = G.systems.find((s: any) => typeof s.callHorse === 'function');
  assert.ok(m, 'the mounts system');
  const sg = G.town?.stableGate ?? { x: -60, z: 20 };
  const x = sg.x, z = sg.z + 5;
  G.player.teleport(x, G.terrain.h(x, z) + 0.1, z);
  m.hPos.set(x, G.terrain.h(x, z), z); m.hState = 'parked';
  assert.ok(m.horse, 'the stable\'s horse is built');
  m.mountHorse();
  assert.equal(m.state(), 'horse');
  // the ride carries the hero into a rock (the verifier's mounted trap): Unstuck dismounts and puts it on open ground
  const p = G.player.pos;
  G.player.placeUnchecked(p.x, p.y - 1.2, p.z);
  G.started = true;
  const r = G.unstuck();
  assert.ok(r, 'Unstuck works mounted');
  assert.equal(m.state(), 'none', 'off the horse');
  assert.equal(here(), 'ok');
});

test('the horse\'s dismount in a solid: off onto open ground', () => {
  const G = g();
  const m = G.systems.find((s: any) => typeof s.callHorse === 'function');
  assert.ok(m?.horse, 'the stable\'s horse is built');
  const sg = G.town?.stableGate ?? { x: -60, z: 20 };
  const x = sg.x, z = sg.z + 5;
  G.player.teleport(x, G.terrain.h(x, z) + 0.1, z);
  m.hPos.set(x, G.terrain.h(x, z), z); m.hState = 'parked';
  m.mountHorse();
  const p = G.player.pos;
  G.player.placeUnchecked(p.x, p.y - 1.2, p.z);   // the ride sank the rider into the ground
  m.dismount();
  assert.equal(m.state(), 'none');
  assert.equal(here(), 'ok');
});

test('the Rock\'s bench: sit, get up, stand on open ground', () => {
  const G = g();
  const it = G.interact.list.find((i: any) => i.id === 'rock_bench');
  assert.ok(it, 'the bench');
  G.player.teleport(it.pos.x, it.pos.y - 0.4, it.pos.z);
  it.onUse();
  assert.ok(G.player.mode, 'sitting');
  G.player.setMode(null);
  assert.equal(here(), 'ok', 'the bench\'s exit');
});

test('every climb in the zone, driven to the top: the hero stands on open ground there', () => {
  const G = g(), bad: string[] = [];
  const climbs = G.interact.list.filter((i: any) => typeof i.id === 'string' && i.id.startsWith('climb#'));
  assert.ok(climbs.length >= 4, 'the climbs: ' + climbs.length);
  for (const it of climbs) {
    G.player.setMode(null);
    G.player.teleport(it.pos.x, it.pos.y - 0.15, it.pos.z);
    it.onUse();
    if (!G.player.mode) { bad.push(it.id + ': did not grab'); continue; }
    // stick up until the climb ends (the mantle over the top), then let go
    let t = 0;
    for (; t < 40 && G.player.mode; t += 1 / 60) { G.input.moveY = 1; G.input.moveX = 0; play(1 / 60); }
    G.input.moveY = 0;
    if (G.player.mode) { bad.push(`${it.id}: still climbing after ${t.toFixed(0)} s`); G.player.setMode(null); continue; }
    if (here() !== 'ok') bad.push(`${it.id} top: ${here()}`);
  }
  assert.deepEqual(bad, []);
});

test('a hero buried against a closed band gate is rescued on its own side, never through the gate', () => {
  const G = g(), RAPIER = W.mod.physics.RAPIER;
  const gate = G.east.gates.find((t: any) => !t.want);
  assert.ok(gate, 'a gate still locked on a new game');
  const [dx, dz] = W.mod.spots.gateDir(gate.def), gy = G.terrain.h(gate.x, gate.z);
  // the hero 0.9 m off the gate's blade, in a rock that reaches the blade: open ground past the blade is nearer than past the rock
  const hx = gate.x + dx * 0.9, hz = gate.z + dz * 0.9, hy = G.terrain.h(hx, hz);
  const rock = G.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(dx ? 1.3 : 2.5, 3, dz ? 1.3 : 2.5).setTranslation(gate.x + dx * 1.55, gy + 1.5, gate.z + dz * 1.55).setCollisionGroups(W.mod.physics.G_WORLD));
  G.physics.step(1e-4);
  try {
    assert.notEqual(G.ground.check(hx, hy, hz), 'ok', 'the hero is buried');
    const side = (s: { x: number; z: number }) => (s.x - gate.x) * dx + (s.z - gate.z) * dz;
    const blind = G.ground.nearest(hx, hy, hz);
    const r = G.ground.nearest(hx, hy, hz, { from: { x: hx, y: hy, z: hz } });
    assert.ok(r, 'open ground in reach');
    assert.ok(side(r) > 0, `on the hero's side of the gate (without the reach test: ${blind && side(blind) < 0 ? 'past the gate' : 'this side'})`);
    // and what the stuck watch does with it, as the game runs it
    G.player.placeUnchecked(hx, hy, hz);
    G.stuck.teleported();
    let res: any = null;
    for (let t = 0; t < 2 && !res; t += 1 / 60) res = G.stuck.update(1 / 60, { pos: G.player.pos, vel: { x: 0, y: 0, z: 0 }, yaw: 0, grounded: true, sliding: false, pushing: false, free: true, interior: false });
    assert.ok(res, 'rescued');
    assert.ok(side(res) > 0, 'the watch\'s rescue stays on the hero\'s side too');
  } finally { G.physics.world.removeCollider(rock, false); G.physics.step(1e-4); }
});

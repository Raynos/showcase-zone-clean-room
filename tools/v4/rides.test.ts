// node --import tsx --test tools/v4/rides.test.ts
// B1. Only place the hero at the start. Keep Rapier, the actual saddle,
// player acceleration and rescue checks live. No fighting or jumping.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from '../../tests/built-world';

type Point = [number, number];
let g: any, horse: any, roads: Point[][], dt = 1 / 30;
before(async () => {
  ({ game: g } = await buildGame({
    save(d) { for (const gate of ['g12', 'g23', 'g34', 'shortcut']) d.flags['gate_' + gate] = 1; },
  }));
  horse = (await load('/src/world/west/kitB.ts')).B.mounts;
  roads = (await load('/src/world/layout.ts')).ROAD_SAMPLES;
  g.player.onLand = (h: number) => g.combat.landHard(h);
});
after(close);

function usePrompt(id: string) {
  g.interact.update();
  assert.equal(g.interact.current?.id, id);
  g.input.press('interact');
  g.interact.update();
  g.input.release('interact');
}

function step(dx = 0, dz = 0, climb = 0) {
  const { player: p, input } = g, f = g.cameraRig.forward(p.pos.clone());
  input.moveX = -f.z * dx + f.x * dz;
  input.moveY = climb || f.x * dx + f.z * dz;
  p.update(dt);
  const at = p.pos.clone();
  g.watchStuck(dt);
  assert.ok(at.distanceTo(p.pos) < 1e-5, 'rescued from ' + at.toArray());
  if (climb || p.pos.y > 12) g.triggers.update(dt);
  g.physics.step(dt);
  input.endFrame();
}

function place([x,z]: Point, yaw: number, ride: boolean, y = g.terrain.h(x,z)) {
  const p = g.player;
  p.setMode(null);
  p.placeUnchecked(x, y + .07, z, yaw);
  g.physics.step(dt);
  if (ride) {
    horse.hPos.copy(p.pos);
    horse.hYaw = yaw;
    const mount = g.interact.list.find((v: {id: string}) => v.id === 'horse_mount');
    assert.ok(mount && (!mount.enabled || mount.enabled()));
    mount.onUse();
  }
  for (let n = 0; n < 8; n++) step();
}

function follow(path: Point[], ride: boolean, reach = .65) {
  const [a,b] = path, p = g.player.pos;
  place(a, Math.atan2(b[0] - a[0], b[1] - a[1]), ride);
  let k = 1, stopped = 0;
  const gap = () => Math.hypot(path[k][0] - p.x, path[k][1] - p.z);
  for (let t = 0; t < 60; t += dt) {
    while (k < path.length - 1 && gap() < (ride ? 4.4 : 1.6)) k++;
    const d = gap();
    if (k === path.length - 1 && d < reach) return;
    const x = p.x, z = p.z;
    step((path[k][0] - x) / d, (path[k][1] - z) / d);
    if (ride) assert.equal(horse.state(), 'horse');
    stopped = Math.hypot(p.x - x, p.z - z) < dt * .5 ? stopped + dt : 0;
    assert.ok(stopped < .5, `stopped at ${p.toArray()} toward ${path[k]}`);
  }
  assert.fail(`timed out at ${p.toArray()} toward ${path[k]}`);
}

for (const ride of [true, false]) {
  for (const name of ['Tallyline', 'Benchmark', 'north gate']) {
    test(`${ride ? 'ride' : 'walk'} both ways to ${name}`, () => {
      const path: Point[] = name === 'Tallyline'
        ? [[0,0],[11,0],[34,0],[47,2],[56,1],[62,-4],[64,-11.5]]
        : name === 'Benchmark'
          ? [[65,73], ...roads[4].filter(([x,z]) => z >= 80 && (x < 180 || z >= 133)), [174.4,132]]
          : roads[4].filter(([x,z]) => x > 179 && z >= 64 && z <= 135);
      follow(path, ride);
      follow(path.reverse(), ride);
    });
  }
}

test('walk the escort route to Egan’s delivery point', async () => {
  const { FIELD_BY_ID } = await load('/src/data/quests-field.ts');
  follow(FIELD_BY_ID.b2_freight.steps[0].path, false, 1);
});

test('the freight stack is in reach from the crane lane', async () => {
  const { FIELD_BY_ID } = await load('/src/data/quests-field.ts');
  const { defend } = await load('/src/systems/objectives/steps.ts');
  const q = FIELD_BY_ID.b2_union, stack = q.steps[0];
  const approaches: Point[][] = [[[58,109],[65,110]], [[58,121]], [[70,126]]];
  for (const approach of approaches) {
    const ctl = defend({ g, q, prog: () => 0 }, stack);
    try {
      follow([...approach,stack.at], false, 3.37);
      usePrompt('fq_b2_union_def');
    } finally { ctl.dispose(); }
  }
});

test('ten offset rides in each direction through both stable gates', () => {
  const { x } = g.town.stableGate;
  for (let i = 0; i < 10; i++) {
    const offset = -3.1 + 6.2 * i / 9;
    const path: Point[] = [[x + offset,16],[x + offset * .6,54]];
    follow(path, true, 1);
    follow(path.reverse(), true, 1);
  }
});

for (const hz of [30, 60]) {
  test(`horse can pull away uphill at both open freight gates at ${hz} Hz`, () => {
    dt = 1 / hz;
    for (const [z,sign] of [[69,1],[93,-1],[-73,1],[-67,-1],[-80,-1]]) {
      follow([[65,z],[65,z + 9 * sign]], true);
    }
  });
}

test('High Workings rail stops a running step and leaves the ladder usable both ways', () => {
  dt = 1 / 30;
  const p = g.player, hp = g.state.d.hp, hud = g.hud;
  const warnings: string[] = [];
  g.hud = new Proxy(hud, { get: (target, key) => key === 'toast'
    ? (title: string) => warnings.push(title) : target[key] });
  try {
    for (const z of [87.2,88,89,90,91,92,93,92.3]) {
      place([z === 92.3 ? 127 : 126.75,z], Math.PI / 2, false, 21);
      for (let k = 0; k < 42; k++) step(1,0);
      assert.ok(p.pos.x < 127.5 && p.pos.y > 20.95, 'fell at z=' + z);
    }
    assert.equal(warnings.filter(t => t === 'Steep drop').length, 1);
  } finally { g.hud = hud; }
  usePrompt('climbdown#hw_ladder');
  for (let k = 0; p.mode && k < 90; k++) step(0,0,-1);
  assert.ok(!p.mode && Math.abs(p.pos.y - 13.5) < .1);
  usePrompt('climb#hw_ladder');
  for (let k = 0; p.mode && k < 100; k++) step(0,0,1);
  assert.ok(!p.mode && Math.abs(p.pos.y - 21) < .1);
  place([126.25,90], 0, false, 21);
  g.interact.update();
  assert.equal(g.interact.current?.id, 'hw_mouth');
  assert.equal(g.state.d.hp, hp);
});

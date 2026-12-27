import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../src/game';
import { trail, vaultRoute } from '../src/systems/navigation';
import { VAULT } from '../src/world/layout';

function route(x: number, h: number, z: number, reachedGallery = false) {
  const pos = { x: VAULT.x + x, y: VAULT.y + h, z };
  const game = { interior: 'vault', player: { pos }, vault: { stage: 'ascent', reachedGallery } } as unknown as Game;
  const steps = vaultRoute(game);
  return trail(game, steps.at(-1)!, steps[0], steps);
}

// Stand on the lip and in all four corners, including the controller's skin.
for (const [name,x0,x1,z0,z1,h,next] of [
  ['West steps', -9.5,-5.5,-19.5,-15.5,1.3,'Second step'],
  ['Second step', -9.5,-5.5,-25.5,-21,2.6,'Shuttle east'],
  ['East landing', 5,9.5,-27,-22,2.9,'Lift steps'],
  ['Lift steps', 5,9.5,-33.5,-29,4.2,'Gallery lift'],
] as const) {
  test(name + ' hands off across the whole platform', () => {
    for (const x of [x0,(x0+x1)/2,x1]) for (const z of [z0,(z0+z1)/2,z1]) {
      for (const height of [h,h+.05]) {
        const path = route(x,height,z);
        assert.equal(path.next.label,next,JSON.stringify({x,height,z}));
        assert.equal(path.points[1].x,path.next.x);
        assert.equal(path.points[1].z,path.next.z);
      }
      assert.equal(route(x,h+.08,z,true).next.label,next,'return to the ledge after a retry');
      assert.equal(route(x,0,z).next.label,'West steps','a fall returns to the first foothold');
    }
  });
}

test('an unlocked express route leaves the lower steps off the atlas', () => {
  const door = route(0,0,-9,true);
  assert.equal(door.next.label,'Ascent door');
  assert.equal(door.points[2].x,VAULT.x-7.5);
  assert.equal(door.points[2].z,-35.6);
  assert.equal(route(-7.5,0,-35.6,true).next.label,'Express lift');
  assert.ok(route(-7.5,9,-37.4,true).next.z < -39.1,'gallery marker stays visible at the express lip');
  for (const h of [.3,4.5,8.4,8.7,9]) {
    const ride = route(-7.5,h,-35.6,true);
    assert.equal(ride.next.label,'North gallery');
    assert.equal(ride.next.x,VAULT.x-7.5);
    assert.ok(ride.next.z < -37.5);
    assert.ok(ride.points.slice(1).every(p => p.y >= VAULT.y+9));
  }
  const exit = route(-7.5,9,-39,true);
  assert.ok(exit.next.z <= -37.5 && exit.next.x > VAULT.x-7.5,'cross on solid gallery flooring');
  assert.equal(route(-.5,9,-39,true).next.label,'Shuttle south');
  assert.equal(route(-7.5,16,-39,true).next.label,'Exam approach');
});

test('the gallery corner and south balcony lead to the next shuttle', () => {
  for (const x of [5.5,6.34]) for (const z of [-41.5,-38.16])
    assert.equal(route(x,9,z,true).next.label,'Shuttle south');
  for (const x of [-9.5,5.5,9.5]) for (const z of [-16,-12.5])
    assert.equal(route(x,12.6,z,true).next.label,'Shuttle north');
});

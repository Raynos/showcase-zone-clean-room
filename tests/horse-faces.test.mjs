import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import * as T from 'three';
import { load, close } from './built-world.ts';

after(close);
const { makeHorse } = await load('/src/entities/humanoid/mounts.ts');

test('galloping horse retains every facing triangle and the live pose in both passes', () => {
  const rig = makeHorse(), root = rig.root;
  const mesh = root.children.find(m => m.isSkinnedMesh);
  const camera = new T.PerspectiveCamera(64, 1.6, .1, 600);
  const light = new T.OrthographicCamera(-20,20,20,-20,.1,200);
  const depth = new T.MeshDepthMaterial({side: T.BackSide});
  root.position.set(-64,.03,-.1);
  const normal = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), ray = new T.Vector3();
  const g = mesh.geometry, index = g.index;
  const removed = [0,0];
  for (let step = 0; step < 10; step++) {
    root.rotation.y = step * .21;
    rig.update(.05, {time:step*.05, speed:14.4, grounded:true, vy:0, turn:.18, rear:0});
    root.updateMatrixWorld(true);
    mesh.skeleton.update();
    const vertices = Array.from({length:g.attributes.position.count}, (_,i) =>
      mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld));
    camera.position.set(-72,3,step*.08); camera.updateMatrixWorld();
    light.rotation.set(-.5,step*.25,.15); light.updateMatrixWorld();
    const bones = mesh.skeleton.boneMatrices.slice();
    for (const shadow of [true,true,false]) {
      const original = {...g.drawRange};
      if (shadow) mesh.onBeforeShadow(null,null,camera,light,g,depth,null);
      else mesh.onBeforeRender(null,null,camera,g,mesh.material,null);
      const selected = g.index.array;
      let cursor = g.drawRange.start;
      const stop = Math.min(selected.length,cursor+g.drawRange.count);
      for (let i = 0; i < index.count; i += 3) {
        const a = index.array[i], b = index.array[i+1], c = index.array[i+2];
        if (cursor < stop && selected[cursor]===a && selected[cursor+1]===b && selected[cursor+2]===c) {
          cursor += 3;
          continue;
        }
        if (shadow) light.getWorldDirection(ray); else ray.subVectors(camera.position,vertices[a]);
        u.subVectors(vertices[b],vertices[a]); v.subVectors(vertices[c],vertices[a]);
        assert.ok(normal.crossVectors(u,v).dot(ray)<0, 'removed a facing triangle');
        removed[+shadow]++;
      }
      assert.equal(cursor,stop);
      if (shadow) mesh.onAfterShadow(null,null,camera,light,g,depth,null);
      else mesh.onAfterRender(null,null,camera,g,mesh.material,null);
      assert.deepEqual(g.drawRange,original);
      assert.equal(g.index,index);
      assert.deepEqual(mesh.skeleton.boneMatrices,bones);
    }
  }
  assert.ok(removed.every(n=>n>0));
});

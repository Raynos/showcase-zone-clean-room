import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cullStandards } from '../src/gfx/standard-cull';

test('merged standards keep flutter clearance and independent evolving camera and sun ranges', () => {
  const pieces = [-8,0,1.3,8].map(x => {
    const g = new T.PlaneGeometry(.4,1).translate(x,0,-5);
    g.setAttribute('aFlutter', new T.Float32BufferAttribute(Array(4).fill([1,0,.12]).flat(),3));
    return g;
  });
  const g = mergeGeometries(pieces), index = g.index!;
  const mesh = new T.Mesh(g,new T.MeshBasicMaterial());
  cullStandards(mesh,pieces);
  pieces.forEach(p=>p.dispose());
  const cam = new T.PerspectiveCamera(40,1,.1,50);
  const sun = new T.OrthographicCamera(-1,1,1,-1,.1,50);
  const far = new T.OrthographicCamera(-10,10,10,-10,.1,50);
  const depth = new T.MeshDepthMaterial();
  const draw = (shadow?: T.OrthographicCamera) => {
    mesh.updateMatrixWorld();
    cam.updateMatrixWorld(); shadow?.updateMatrixWorld();
    if (shadow) mesh.onBeforeShadow(null!,null!,cam,shadow,g,depth,null!);
    else mesh.onBeforeRender(null!,null!,cam,g,mesh.material,null!);
    const out = Array.from(g.index!.array.slice(0,g.drawRange.count)).filter((_,i)=>i%6===0);
    if (shadow) mesh.onAfterShadow(null!,null!,cam,shadow,g,depth,null!);
    else mesh.onAfterRender(null!,null!,cam,g,mesh.material,null!);
    assert.equal(g.index,index);
    assert.deepEqual(g.drawRange,{start:0,count:Infinity});
    return out;
  };
  assert.deepEqual(draw(sun),[4,8]); // x=1.10 can flutter into the tile
  assert.deepEqual(draw(far),[0,4,8,12]);
  cam.position.x = -8;
  assert.deepEqual(draw(),[0]);
  assert.deepEqual(draw(sun),[4,8]);
  sun.position.x = 30;
  assert.deepEqual(draw(sun),[]);
  mesh.position.x = 22;
  assert.deepEqual(draw(sun),[12]);
  mesh.position.x = 0;
  assert.deepEqual(draw(far),[0,4,8,12]);
});

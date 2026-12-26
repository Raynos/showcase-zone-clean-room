import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WallCull } from '../src/gfx/wall-cull';
import { FarCull } from '../src/gfx/farcull';
import { terrainBatch } from '../src/gfx/terrain-batch';
import { cullSentry } from '../src/gfx/sentry-cull';
import { ChunkCull } from '../src/gfx/chunk-cull';
import { CASTER, Chunks } from '../src/world/chunks';

test('ridge occlusion needs continuous solid terrain, clearance at the lens and coverage to both corners', () => {
  const heights = new Float32Array(65*65), group = new THREE.Group();
  const camera = new THREE.PerspectiveCamera(55, 2, .1, 500);
  camera.position.set(0,2,0);
  const row = 44*65;
  heights.fill(8, row+18, row+47);
  let walls = new WallCull({heights, group}, 64);
  const hidden = (x = 0, y = 2, z = 44) => {
    walls.update(camera, .01);
    return walls.hidden(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,y,z), new THREE.Vector3(2,2,2)));
  };
  assert.ok(hidden());
  assert.ok(!hidden(0,2,20));
  assert.ok(!hidden(0,14));
  assert.ok(!hidden(51));
  group.visible = false; assert.ok(!hidden());
  group.visible = true; assert.ok(hidden());
  camera.position.y = .05; assert.ok(!hidden());
  camera.position.set(0,2,48); assert.ok(hidden(0,2,0));
  camera.position.set(0,2,0);
  // Hole at a fine-only vertex. The coarse level bridges the gap.
  heights[row+33] = 0;
  walls = new WallCull({heights, group}, 64);
  assert.ok(!hidden(4));
});

test('hidden crowd roots sleep only during the draw and update normally on re-entry', () => {
  const scene = new THREE.Scene(), crowd = new THREE.Group(), root = new THREE.Group();
  const mesh = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const camera = new THREE.PerspectiveCamera(), cull = new FarCull();
  scene.add(crowd); crowd.add(root); root.add(mesh);
  for (let i=0; i<8; i++) crowd.add(new THREE.Group());
  const custom = crowd.children[1];
  let visits = 0;
  custom.visible = root.visible = false;
  custom.updateMatrixWorld = () => { visits++; };
  root.position.x = 12;
  cull.hide(scene,camera,600); scene.updateMatrixWorld(true);
  assert.equal(visits,1); assert.equal(mesh.matrixWorld.elements[12],0);
  cull.show();
  assert.equal(root.visible,false);
  assert.equal(root.updateMatrixWorld, THREE.Object3D.prototype.updateMatrixWorld);
  root.visible = true; scene.updateMatrixWorld();
  assert.equal(mesh.matrixWorld.elements[12],12);
});

test('ground submission preserves slab LODs, caster prefix and a separate resident range per cascade', () => {
  const mat = new THREE.MeshBasicMaterial();
  const camera = new THREE.PerspectiveCamera(70,2,.1,200);
  const slabs = [-1,1].map(x => {
    const pos = Float32Array.of(x,0,0,x+1,0,0,x,1,0,x+1,1,0);
    return {pos, nor: new Float32Array(pos.length), indices: Uint16Array.of(0,1,2,1,3,2,0,3,2),
      fine: 6, castN: 3, castBox: new THREE.Box3().setFromArray(pos)};
  });
  const f = new THREE.Frustum(), near = new THREE.Frustum(), far = new THREE.Frustum();
  const mesh = terrainBatch(slabs,mat,()=>10,()=>[near,far]);
  const g = mesh.geometry, index = g.index!;
  const draw = (z: number) => {
    camera.position.z = z; camera.updateMatrixWorld();
    f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    assert.ok(mesh.intersectsFrustum(f));
    mesh.onBeforeRender(null!,null!,camera,g,mat,null!);
    return Array.from(index.array.slice(0,g.drawRange.count));
  };
  assert.deepEqual(draw(5), [0,1,2,1,3,2,4,5,6,5,7,6]);
  const version = index.version;
  draw(5); assert.equal(index.version, version);
  assert.deepEqual(draw(50), [0,3,2,4,7,6]);
  const light = new THREE.OrthographicCamera();
  light.rotateY(Math.PI); light.updateMatrixWorld();
  for (const [i,pass] of [near,far].entries()) {
    pass.copy(f);
    assert.ok(mesh.intersectsFrustum(pass));
    mesh.onBeforeShadow(null!,mesh,camera,light,g,mat,null!);
    assert.deepEqual(g.drawRange,{start:12+i*6,count:6});
    assert.deepEqual(Array.from(index.array.slice(g.drawRange.start,g.drawRange.start+6)),[0,1,2,4,5,6]);
  }
  const depth = new THREE.MeshDepthMaterial({side: THREE.BackSide});
  assert.ok(mesh.intersectsFrustum(near));
  mesh.onBeforeShadow(null!,mesh,camera,light,g,depth,null!);
  assert.equal(g.drawRange.count,6);
  light.rotateY(Math.PI); light.updateMatrixWorld();
  mesh.onBeforeShadow(null!,mesh,camera,light,g,depth,null!);
  assert.equal(g.drawRange.count,0);
  depth.side = THREE.DoubleSide;
  mesh.onBeforeShadow(null!,mesh,camera,light,g,depth,null!);
  assert.equal(g.drawRange.count,6);
  assert.equal(draw(5).length,12);
});

test('sentry keeps mixed, degenerate and front faces, reverses for shadows and restores the original shared index', () => {
  const g = new THREE.BufferGeometry(), mat = new THREE.MeshBasicMaterial();
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,0,2,0],3));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,.5,.5,0,0],4));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Uint16Array(16),4));
  const faces = Array.from({length:300},()=>[0,1,2,0,2,1]).flat();
  g.setIndex([...faces,0,0,0,0,3,1]);
  const original = g.index!, mesh = new THREE.SkinnedMesh(g,mat), bone = new THREE.Bone();
  mesh.add(bone); mesh.bind(new THREE.Skeleton([bone])); mesh.skeleton.update();
  const camera = new THREE.PerspectiveCamera(), light = new THREE.OrthographicCamera();
  const depth = new THREE.MeshDepthMaterial({side: THREE.BackSide});
  cullSentry(mesh);
  const draw = (shadow: boolean) => {
    camera.updateMatrixWorld(); light.updateMatrixWorld();
    if (shadow) mesh.onBeforeShadow(null!,mesh,camera,light,g,depth,null!);
    else mesh.onBeforeRender(null!,null!,camera,g,mat,null!);
    const index = g.index!, count = g.drawRange.count;
    if (shadow) mesh.onAfterShadow(null!,mesh,camera,light,g,depth,null!);
    else mesh.onAfterRender(null!,null!,camera,g,mat,null!);
    assert.equal(g.index,original); assert.equal(g.drawRange.count,Infinity);
    return {index,count, first:Array.from(index.array.slice(0,3)),tail:Array.from(index.array.slice(count-6,count))};
  };
  camera.position.z = 8;
  const colour = draw(false);
  assert.equal(colour.count,906); assert.deepEqual(colour.first,[0,1,2]);
  assert.deepEqual(colour.tail,[0,0,0,0,3,1]);
  const shadow = draw(true), version = shadow.index.version;
  assert.deepEqual(shadow.first,[0,2,1]);
  assert.equal(draw(true).index,shadow.index); assert.equal(shadow.index.version,version);
  bone.rotation.y = Math.PI; mesh.updateMatrixWorld(true); mesh.skeleton.update();
  assert.deepEqual(draw(false).first,[0,2,1]); assert.deepEqual(draw(true).first,[0,1,2]);
  camera.position.z = -8; assert.deepEqual(draw(false).first,[0,1,2]);
  mat.side = THREE.DoubleSide;
  assert.equal(draw(false).index,original);
});

test('colour reuse invalidates on a mutable frustum, an occluder or detail change even when shadows draw first', () => {
  const p = Float32Array.of(-1,0,-20, 1,0,-20, 0,1,-20);
  const runs = new ChunkCull(Uint16Array.of(0,1,2),p,null,new THREE.Box3().setFromArray(p),0,Float32Array.of(0,-20));
  const cam = new THREE.PerspectiveCamera(55,2,.1,100), f = new THREE.Frustum(), walls = new WallCull();
  const colour = () => {
    cam.updateMatrixWorld();
    f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    walls.update(cam,.01);
    return runs.prepare(0,f,cam.position,0,3,walls);
  };
  assert.equal(colour(),3);
  assert.equal(runs.index.version,0);
  assert.equal(runs.select(1,f,new THREE.Vector3(0,0,1),0,3),3);
  runs.index.array.fill(9); // shared staging overwritten by another draw
  assert.equal(runs.submit(0),3);
  assert.deepEqual(Array.from(runs.index.array.slice(0,3)),[0,1,2]);
  const version = runs.index.version, wallVersion = walls.version;
  assert.equal(colour(),3); runs.submit(0);
  assert.equal(version,runs.index.version);
  cam.rotateY(Math.PI); assert.equal(colour(),0);
  assert.equal(wallVersion,walls.version);
  cam.rotation.set(0,0,0); assert.equal(colour(),3);
  runs.detail(cam.position,.1,()=>0,()=>0,1);
  runs.select(1,f,new THREE.Vector3(0,0,1),0,3);
  assert.equal(colour(),0);
  runs.detail(cam.position,.1,()=>0,()=>3,1); assert.equal(colour(),3);
  const wall = new THREE.BoxGeometry(10,10,1).translate(0,0,-10);
  walls.add(Array.from(wall.attributes.position.array),Array.from(wall.index!.array),0,10);
  assert.equal(colour(),0);
  cam.near=11; cam.updateProjectionMatrix();
  assert.equal(colour(),3);
});

test('empty colour and depth draws skip submission without blocking pending uploads or alternate views', t => {
  const g = new THREE.PlaneGeometry(2,2).translate(0,0,-6);
  const material = new THREE.MeshBasicMaterial(), mesh = new THREE.Mesh(g,material);
  g.computeBoundingBox();
  const p = g.attributes.position.array as Float32Array;
  const indices = Uint16Array.of(0,1,2,2,1,3);
  const runs = new ChunkCull(indices,p,null,g.boundingBox!,0);
  const chunks = new Chunks(), cell = {mesh, box:g.boundingBox!, main:6, start:0, flat:0, total:6,
    cast:0, always:6, sizes:new Float32Array(), counts:new Uint32Array(), tSizes:new Float32Array(),
    tCounts:new Uint32Array(), uploaded:false, force:false, bias:0, off:false, cls:'near', vbytes:36};
  const cam = new THREE.PerspectiveCamera(60,1,.1,100);
  const light = new THREE.OrthographicCamera(-5,5,5,-5,.1,100);
  const f = new THREE.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
  const shadow = new THREE.Frustum().setFromProjectionMatrix(light.projectionMatrix);
  const {frusta,cameras} = CASTER;
  t.after(()=>{CASTER.frusta=frusta; CASTER.cameras=cameras;});
  CASTER.frusta=[shadow]; CASTER.cameras=[light];
  chunks['bindCell'](cell,false,runs,indices);
  chunks.update(cam,600);
  assert.equal(mesh.intersectsFrustum(f),false);
  cell.force=true; assert.equal(mesh.intersectsFrustum(f),true);
  mesh.onBeforeRender(null!,null!,cam,g,material,null!);
  assert.equal(g.drawRange.count,0);
  cell.force=false;
  assert.ok(mesh.intersectsFrustum(shadow));
  mesh.onBeforeShadow(null!,mesh,cam,light,g,material,null!);
  assert.deepEqual(g.drawRange,{start:6,count:6});
  light.rotateY(Math.PI); light.updateMatrixWorld();
  assert.equal(mesh.intersectsFrustum(shadow),false);
  const other = new THREE.PerspectiveCamera(30,1,.1,100);
  assert.ok(mesh.intersectsFrustum(f.setFromProjectionMatrix(other.projectionMatrix)));
});

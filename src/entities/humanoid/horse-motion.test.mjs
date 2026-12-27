// node --import tsx --test src/entities/humanoid/horse-motion.test.mjs
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Group, Vector3 } from 'three';
import { load, close } from '../../../tests/built-world.ts';

after(close);
const { makeHorse } = await load('/src/entities/humanoid/mounts.ts');

function horse(hz = 60) {
  const rig = makeHorse(), { root, saddle } = rig, body = saddle.parent;
  const mesh = root.children.find(m => m.isSkinnedMesh);
  const { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes;
  const head = mesh.skeleton.bones.find(b => b.parent.parent === body && b.position.y === .74);
  const tips = [], bases = [], soles = [], bits = [], grips = [];
  let belly;
  // Identify points by their sculpted positions. Read the skin in the
  // parent's space so a turn of the whole horse can't pass for ear motion.
  for (let i=0; i<position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    if (uv.getX(i) === 70 && y > .26) tips.push(i);
    if (Math.hypot(Math.abs(x)-.074,y-.11,z+.031) < 1e-6) bases.push(i);
    if (Math.hypot(x,y+.30,z+.15) < 1e-6) belly = i;
    if (uv.getX(i) === 90 && Math.abs(y+.52) < 1e-6) soles.push(i);
    if (mesh.skeleton.bones[skinIndex.getY(i)] === head && skinWeight.getY(i) === 1) bits.push(i);
    if (Math.hypot(Math.abs(x)-.093,y-.505,z-.259) < .01) grips.push(i);
  }
  const point = (i,parent) => parent.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
  let time = 0;
  function step(seconds, pose={}, rate=0) {
    for (let f=0; f<Math.round(seconds*hz); f++) {
      time += 1/hz;
      root.rotation.y += rate/hz;
      rig.update(1/hz,{time,speed:0,grounded:true,vy:0,turn:0,rear:0,...pose});
    }
    root.updateMatrixWorld(true);
    return tips.map(i=>point(i,head));
  }
  function contact() {
    assert.equal(soles.length,96);
    for (const i of soles) assert.ok(Math.abs(point(i,root).y)<1e-5);
  }
  function reins() {
    for (const [ends,parent,x,y,z] of [[bits,head,.088,-.055,.391],[grips,body,.093,.505,.259]]) {
      assert.equal(ends.length,12);
      for (const side of [-1,1]) {
        const centre = new Vector3();
        for (const i of ends) if (position.getX(i)*side>0) centre.add(point(i,parent));
        assert.ok(centre.multiplyScalar(1/6).distanceTo(new Vector3(side*x,y,z))<1e-5);
      }
    }
  }
  return {rig,mesh,body,head,root,step,contact,reins,belly:()=>point(belly,body).y,
    bases:()=>bases.map(i=>point(i,head)), muzzle:()=>head.localToWorld(new Vector3(0,-.05,.54))};
}

test('one shared skin, independent listening on the first and cached horse', () => {
  const a = horse(), b = horse();
  assert.equal(a.mesh.geometry,b.mesh.geometry);
  assert.deepEqual(a.rig.stats,{meshes:1,tris:20536});
  for (const h of [a,b]) {
    h.mesh.skeleton.computeBoneTexture();
    assert.equal(h.mesh.skeleton.boneTexture.image.width,12);
    const quiet = h.step(.2), bases = h.bases();
    const [right,left] = h.step(.1,{},.55);
    assert.ok(left.x > .16 && right.x > -.14 && h.head.rotation.y < .06);
    h.step(.85,{},.55);
    assert.ok(h.head.rotation.y > .1 && h.body.position.x > .02);
    assert.ok(quiet[1].distanceTo(left) > .07);
    assert.equal(bases.length,2);
    for (const [i,v] of h.bases().entries()) assert.ok(v.distanceTo(bases[i]) < 1e-6);
    h.contact(); h.reins();
  }
  b.step(1,{},-.55);
  assert.ok(b.head.rotation.y < -.1 && a.head.rotation.y > .1);
});

test('breathing and held glances leave the feet planted, without a startle on reparent', () => {
  const h = horse(), start = h.step(.1);
  new Group().add(h.root);
  h.root.rotation.y += .02;
  const still = h.step(.5);
  assert.ok(still[0].distanceTo(start[0]) < 1e-6);
  const breath = [], tips = [];
  for (let i=0; i<80; i++) {
    tips.push(h.step(.1));
    breath.push(h.belly());
    h.contact();
  }
  assert.ok(Math.max(...breath)-Math.min(...breath) > .018);
  assert.ok(tips.some(pair => pair.some((p,i)=>p.distanceTo(start[i])>.022)));
  assert.ok(tips.filter(pair => pair.every((p,i)=>p.distanceTo(start[i])<.001)).length>15);
});

test('inner ear follows a bend, both prick at takeoff, one checks back on pulling up', () => {
  for (const hz of [30,60,120]) {
    const h = horse(hz);
    h.step(3,{speed:14.4});
    for (const turn of [1,-1]) {
      const [right,left] = h.step(.4,{speed:14.4,turn});
      assert.ok(turn*(left.y-right.y)>.065);
      h.reins();
    }
    const tips = h.step(.1,{speed:14.4,grounded:false});
    assert.ok(tips.every(p=>p.y>.245));
    h.step(.25,{speed:14.4,grounded:false,vy:5});
    h.step(.3,{speed:14.4,grounded:false,vy:-8});
    h.reins();
    h.step(.7,{speed:12});
    const [right,left] = h.step(.5);
    assert.ok(right.y<.16 && left.y>.25);
    h.contact(); h.reins();
  }
});

test('stop and touchdown carry the muzzle through the change of gait while the saddle still loads', () => {
  for (const offset of [0,.1,.2,.3]) {
    const h = horse();
    h.step(3+offset,{speed:14.4});
    const running = h.muzzle().y;
    h.step(1/60);
    assert.ok(Math.abs(h.muzzle().y-running)<.08);
    h.step(.5);
    h.contact();
    const standing = h.body.position.y;
    h.step(.1,{grounded:false});
    assert.ok(standing-h.body.position.y>.085);
    h.contact();
    h.step(.25,{grounded:false,vy:6});
    h.step(.35,{grounded:false,vy:-10});
    const fall = h.muzzle().y;
    h.step(1/60);
    assert.ok(h.body.position.y<1.12 && Math.abs(h.muzzle().y-fall)<.1);
    h.step(.8);
    h.contact(); h.reins();
    assert.ok(h.body.position.y>1.19);
  }
});

// Run with npx tsx tools/highland/check-scarf.ts
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Ribbon, ROOK_NECKCLOTH } from '../../src/entities/humanoid/ribbon';
import { HERO_LOOK } from '../../src/entities/humanoid/looks';
import { GU } from '../../src/gfx/material';
const scarf = { ...ROOK_NECKCLOTH, color: HERO_LOOK.accent! };
const material = new THREE.MeshBasicMaterial();
const side = new THREE.Vector3(1,0,0), back = new THREE.Vector3(0,0,-1);
const anchor = new THREE.Vector3(), hip = new THREE.Vector3(), chest = new THREE.Vector3();
const inv = new THREE.Matrix4();

function walk(frames: number[]) {
  const ribbon = new Ribbon(scarf,material);
  function frame(dt: number, t: number) {
    const x = .15 * Math.sin(4*t), z = 2*t;
    anchor.set(x,1.40,z-.15);
    hip.set(x,.77,z-.08);
    chest.set(x,1.15,z-.08);
    inv.makeTranslation(-x,0,-z);
    ribbon.update(dt,t,anchor,side,back,hip,chest,.155,0,inv,1);
  }
  frame(0,0);
  let ticks=0, i=0;
  while (ticks < 720) {
    const advance = Math.min(720-ticks, frames[i++ % frames.length]);
    ticks += advance;
    frame(advance/240,ticks/240);
  }
  const copy = () => Float32Array.from(ribbon.mesh.geometry.getAttribute('position').array);
  const pose = copy();
  assert.ok(pose.every(Number.isFinite));
  for(let k=0;k<24;k++) frame(0,3);
  assert.deepEqual(copy(),pose,'paused cloth moved');
  ribbon.dispose();
  return pose;
}

const reference=walk([4]);
for(const timing of [[8],[2],[3,8,2,5]]) {
  const run=walk(timing);
  let error=0;
  for(let i=0;i<run.length;i+=3) {
    error=Math.max(error,Math.hypot(run[i]-reference[i],run[i+1]-reference[i+1],run[i+2]-reference[i+2]));
  }
  console.log('Frame durations in 240 Hz ticks',timing,'max vertex deviation',error.toFixed(4),'m');
  assert.ok(error<.025,'frame-rate dependent scarf swing');
}
// Let the same scarf settle while the wearer stands still. Measure the hem in
// the wind direction using the middle vertices of its front and back faces.
function settledHem(wind: number) {
  GU.uWind.value.set(1,0,wind,0);
  const ribbon = new Ribbon(scarf,material);
  anchor.set(0,1.40,-.15);
  hip.set(0,.77,-.08); chest.set(0,1.15,-.08); inv.identity();
  for (let i=0;i<=600;i++) ribbon.update(i===0 ? 0 : 1/60,i/60,anchor,side,back,hip,chest,.155,0,inv,1);
  const verts = ribbon.mesh.geometry.getAttribute('position');
  const stride = verts.count/(scarf.n+1), columns=stride/2, middle=(columns-1)/2;
  const tip = .5*(verts.getX(scarf.n*stride+middle)+verts.getX(scarf.n*stride+middle+columns));
  const point = (i: number) => new THREE.Vector3().fromBufferAttribute(verts,i);
  // The binding at the back of the authored neck wrap has a 24 mm radius.
  const binding = point(0).distanceTo(point(columns-1));
  assert.ok(binding>.044 && binding<.049, 'tail does not fit inside the neck binding');
  const spread = point(4*stride).distanceTo(point(4*stride+columns-1));
  assert.ok(spread>.26 && spread<.30, 'gather failed to open out below the knot');
  ribbon.dispose();
  return tip;
}
const calm = settledHem(0), sheltered = settledHem(.06), exposed = settledHem(1);
const storm = settledHem(3), extreme = settledHem(8);
assert.ok(Math.abs(calm-sheltered)<.015,'indoor scarf caught outdoor wind');
assert.ok(exposed-sheltered>.20,'outdoor breeze failed to displace the hem');
assert.ok(storm>exposed && Math.abs(storm-extreme)<.001,'storm pressure did not saturate');
console.log('Hem offset in calm, shelter, open country and storm', [calm,sheltered,exposed,storm].map(x=>x.toFixed(3)));
// A mounted rider drops almost two metres on landing while still moving at a gallop.
GU.uWind.value.set(0,0,0,0);
const ridingScarf = new Ribbon(scarf,material);
let highest = 0, shortestTrail = Infinity, totalTrail = 0, samples = 0;
for (let i=0;i<=180;i++) {
  const t=i/60, z=14*t, jump=Math.max(0,1.9-12*(t-1.5)**2);
  anchor.set(0,2.2+jump,z);
  hip.set(0,anchor.y-.6,z+.05);
  chest.set(0,anchor.y-.25,z+.05);
  inv.identity();
  ridingScarf.update(i ? 1/60 : 0,t,anchor,side,back,hip,chest,.155,0,inv,1,undefined,true);
  if (i<60) continue;
  const vertices = ridingScarf.mesh.geometry.getAttribute('position');
  for (let v=0;v<vertices.count;v++) highest=Math.max(highest,vertices.getY(v)-anchor.y);
  const trail=z-vertices.getZ(vertices.count-1);
  shortestTrail=Math.min(shortestTrail,trail);
  totalTrail+=trail;
  samples++;
}
console.log('Mounted scarf maximum lift and minimum trail',highest,shortestTrail);
assert.ok(highest<.25, 'scarf lifted above the rider on a jump');
assert.ok(shortestTrail>.2 && totalTrail/samples>.55, 'hem failed to trail behind the galloping rider');
ridingScarf.dispose();

// Accelerate at Rook's ground rate with a following breeze, brake, jump in
// place and reverse into a gust. Exercise both sides of the actual mesh:
// a centreline can pass below the hair while the raised selvedge hides it.
function checkSilhouette(hz: number) {
  const ribbon = new Ribbon(scarf, material);
  const vertices = ribbon.mesh.geometry.getAttribute('position');
  const normals = ribbon.mesh.geometry.getAttribute('normal');
  const stride = vertices.count / (scarf.n + 1);
  const point = new THREE.Vector3(), delta = new THREE.Vector3(), axis = new THREE.Vector3();
  const up = new THREE.Vector3(), forward = new THREE.Vector3(), frame = new THREE.Matrix4();
  // Shop blade, relative to the neck binding, from the sword mount in rig.ts.
  const sword = { object: new THREE.Object3D(), base: new THREE.Object3D(), tip: new THREE.Object3D() };
  sword.base.position.set(0, .12, .005);
  sword.tip.position.set(0, .95, .034);
  const mount = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1), new THREE.Vector3(.52, -.854, 0).normalize(), new THREE.Vector3(.854, .52, 0).normalize(),
  ).setPosition(-.271, .055, -.079);
  const toBlade = new THREE.Matrix4(), identity = new THREE.Matrix4();
  const hem = scarf.n * stride + (stride / 2 - 1) / 2;
  let braking = 0, settled = 0;
  let z = 0, lift = -Infinity, reach = 0, clearance = Infinity, steel = Infinity, trail = 0;
  for (let i = 0; i <= 5 * hz; i++) {
    const t = i / hz, dt = i ? 1 / hz : 0;
    const speed = Math.max(0, Math.min(6.6, 58 * (t - 1), 46 * (2 - t)));
    z += speed * dt;
    const jump = Math.max(0, 1.75 - 12 * (t - 2.7) ** 2);
    const yaw = Math.PI * THREE.MathUtils.smoothstep(t, 3.3, 3.55)
      + 2 * Math.PI * THREE.MathUtils.smoothstep(t, 4, 4.5);
    const pitch = .03 * speed;
    side.set(Math.cos(yaw), 0, -Math.sin(yaw));
    back.set(-Math.sin(yaw), 0, -Math.cos(yaw)).applyAxisAngle(side, pitch);
    up.crossVectors(side, back);
    chest.set(0, 1.145 + jump + .01 * speed * Math.sin(18 * t), z).addScaledVector(back, .095);
    hip.copy(chest).addScaledVector(up, -.38);
    anchor.copy(chest).addScaledVector(side, .081).addScaledVector(up, .255).addScaledVector(back, .051);
    frame.makeBasis(side, up, forward.copy(back).negate()).setPosition(anchor);
    sword.object.matrixWorld.multiplyMatrices(frame, mount);
    toBlade.copy(sword.object.matrixWorld).invert();
    GU.uWind.value.set(.6, -.8, t < 3.3 ? 1 : 3, 0);
    const stowed = t < 4 || t >= 4.5;
    ribbon.update(dt, 120 + t, anchor, side, back, hip, chest, .156, 0, identity, 1, stowed ? sword : undefined);
    axis.subVectors(chest, hip);
    for (let j = stride; j < vertices.count; j++) {
      point.fromBufferAttribute(vertices, j);
      delta.subVectors(point, anchor);
      lift = Math.max(lift, delta.y);
      reach = Math.max(reach, delta.length());
      if (j === hem) {
        if (speed === 6.6) trail = Math.max(trail, delta.dot(back));
        if (t === 2) braking = delta.dot(back);
        if (t === 2.2) settled = delta.dot(back);
      }
      delta.subVectors(point, hip);
      delta.addScaledVector(axis, -THREE.MathUtils.clamp(delta.dot(axis) / axis.lengthSq(), 0, 1));
      clearance = Math.min(clearance, delta.length() - .156);
      if (stowed) {
        point.applyMatrix4(toBlade);
        const f = (point.y - .12) / .83;
        if (f > 0 && f < 1 && Math.abs(point.z - (.005 + .029*f)) < .05) steel = Math.min(steel, -point.x);
      }
      assert.ok(delta.fromBufferAttribute(normals, j).lengthSq() > .99, 'collapsed cloth normal');
    }
  }
  console.log('Neckcloth at', hz, 'Hz, lift, reach, body and blade clearances, trail at speed, stop and +200 ms',
    [lift, reach, clearance, steel, trail, braking, settled].map(x => x.toFixed(4)));
  assert.ok(lift < .065, 'a fold rose into the head silhouette');
  assert.ok(reach < 1.07, 'cloth stretched through a turn');
  assert.ok(clearance >= -1e-5, 'a fold entered the torso');
  assert.ok(steel >= .0389 && steel < .05, 'missing stowed blade contact');
  assert.ok(trail > .6, 'scarf failed to stream out on acceleration');
  assert.ok(braking > settled + .10 && braking < trail, 'hem lost its follow-through on braking');
  ribbon.dispose();
}
for (const hz of [30, 60, 120]) checkSilhouette(hz);

// Roll the chest through a forward dodge. At full tuck the binding can be
// under the ground plane. Only the bound row should follow it through.
function checkRoll() {
  const ribbon = new Ribbon(scarf, material);
  const vertices = ribbon.mesh.geometry.getAttribute('position');
  const stride = vertices.count / (scarf.n + 1);
  const up = new THREE.Vector3(), hem = new THREE.Vector3(), point = new THREE.Vector3();
  side.set(1, 0, 0);
  GU.uWind.value.set(0, 0, 0, 0);
  inv.identity();
  let lowest = Infinity, reach = 0, slip = 0;
  for (let i = 0; i <= 120; i++) {
    const progress = THREE.MathUtils.clamp((i - 30) / 24, 0, 1);
    const pitch = 2 * Math.PI * progress;
    back.set(0, Math.sin(pitch), -Math.cos(pitch));
    up.crossVectors(side, back);
    hip.set(0, .77 - .26 * Math.sin(pitch / 2), 2.6 * progress);
    chest.copy(hip).addScaledVector(up, .38);
    anchor.copy(chest).addScaledVector(side, .081).addScaledVector(up, .255).addScaledVector(back, .051);
    ribbon.update(i ? 1 / 60 : 0, i / 60, anchor, side, back, hip, chest, .156, 0, inv, 1);
    for (let j = stride; j < vertices.count; j++) {
      point.fromBufferAttribute(vertices, j);
      lowest = Math.min(lowest, point.y);
      reach = Math.max(reach, point.distanceTo(anchor));
    }
    hem.fromBufferAttribute(vertices, scarf.n * stride + (stride / 2 - 1) / 2).sub(anchor);
    if (progress === .5) slip = hem.dot(side);
  }
  console.log('Roll floor clearance, reach, lateral slip and recovery', [lowest, reach, slip, -hem.y].map(x => x.toFixed(4)));
  assert.ok(lowest >= 0, 'free pleats went through the floor during a roll');
  assert.ok(reach < 1.1, 'roll stretched the hem');
  assert.ok(slip > .15, 'cloth trapped between rolling shoulders and floor');
  assert.ok(hem.y < -.65, 'scarf did not settle after a roll');
  ribbon.dispose();
}
checkRoll();
material.dispose();

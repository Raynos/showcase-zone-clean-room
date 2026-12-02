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
material.dispose();

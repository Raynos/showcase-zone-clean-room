// Run with npx tsx tools/highland/check-scarf.ts
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Ribbon, type RibbonSpec } from '../../src/entities/humanoid/ribbon';
import { GU } from '../../src/gfx/material';
const scarf: RibbonSpec = {
  n: 14, segLen: .070, w0: .092, w1: .080, heavy: .50, stiff: .20,
  color: 0x884c36, anchor: [0,0,0],
};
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
  const tip = .5*(verts.getX(scarf.n*10+2)+verts.getX(scarf.n*10+7));
  ribbon.dispose();
  return tip;
}
const calm = settledHem(0), sheltered = settledHem(.06), exposed = settledHem(1);
const storm = settledHem(3), extreme = settledHem(8);
assert.ok(Math.abs(calm-sheltered)<.015,'indoor scarf caught outdoor wind');
assert.ok(exposed-sheltered>.20,'outdoor breeze failed to displace the hem');
assert.ok(storm>exposed && Math.abs(storm-extreme)<.001,'storm pressure did not saturate');
console.log('Hem offset in calm, shelter, open country and storm', [calm,sheltered,exposed,storm].map(x=>x.toFixed(3)));
material.dispose();

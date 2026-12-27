import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FittingFrames, poseKey } from '../src/ui/panels/fitting-frames';
import type { Keepsake } from '../src/data/economy';

test('fittings separate paid upgrades, comparison crops, weapons, turns and arriving paint', () => {
  const gear = { weapon:'shop_blade' as const, armor:1, boots:0, forge:0 };
  const view = { step:0, back:false };
  const key = poseKey(gear,{},view,0,0,0);
  assert.equal(poseKey({...gear},{},{...view},0,0,0),key);
  const variants = [key,
    poseKey(gear,{boots:0},view,0,0,0),
    poseKey(gear,{armor:1},view,0,0,0),
    poseKey(gear,{forge:0},view,0,0,0),
    poseKey(gear,{close:true},view,0,0,0),
    poseKey(gear,{weapon:gear.weapon},view,0,0,0),
    poseKey({...gear, boots:1},{},view,0,0,0),
    poseKey({...gear, armor:2},{},view,0,0,0),
    poseKey({...gear, forge:1},{},view,0,0,0),
    poseKey({...gear, weapon:'trainer_bow'},{},view,0,0,0),
    ...[0,1].map(slot=>poseKey({...gear,hat:{slot} as Keepsake},{},view,0,0,0)),
    poseKey(gear,{},{step:12, back:false},0,0,0),
    poseKey(gear,{},{step:0, back:true},0,0,0),
    poseKey(gear,{},view,1,0,0),
    poseKey(gear,{},view,0,1,0),
    poseKey(gear,{},view,0,0,1)];
  assert.equal(new Set(variants).size,variants.length);
});

test('paired previews copy each read once, turn back without reading and reuse four buffers across canvases', () => {
  let allocated = 0;
  function target() {
    let rgba: number[] = [];
    const canvas = {width:1, height:1, getContext:()=>({
      createImageData(w:number,h:number) { allocated++; return {data:new Uint8ClampedArray(w*h*4)}; },
      putImageData(image:ImageData) { rgba = Array.from(image.data); },
    })} as unknown as HTMLCanvasElement;
    return {canvas, read:()=>rgba};
  }
  const cache = new FittingFrames(), previous = target(), current = target();
  const bytes = new Uint8Array([1,2,3,4]);
  for (const k of ['before','after','turned1','turned2']) {
    cache.paint(previous.canvas,k,bytes);
    bytes[0]++;
  }
  assert.equal(cache.take(current.canvas,'before'),true);
  assert.deepEqual(current.read(),[1,2,3,4]);
  cache.paint(current.canvas,'upgrade',bytes);
  assert.equal(cache.take(current.canvas,'after'),false);
  assert.deepEqual(current.read(),[5,2,3,4]);
  for (let i=0;i<150;i++) {
    cache.paint(current.canvas,'turn'+i,bytes);
    assert.equal(cache.take(current.canvas,'before'),true);
    assert.deepEqual(current.read(),[1,2,3,4]);
  }
  assert.equal(allocated,4);
});

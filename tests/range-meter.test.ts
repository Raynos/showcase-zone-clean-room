import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { reservePlate } from '../src/ui/nameplates';
import type { Game } from '../src/game';
import { rangeMeter } from '../src/world/west/range-meter';

test('a full combo updates the meter before release, then each hit ages out only once', t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis,'document');
  const text: string[] = [];
  let draws = 0;
  const ctx = {
    fillRect() {}, strokeRect() { draws++; text.length = 0; }, beginPath() {}, lineTo() {}, stroke() {}, moveTo() {},
    fillText(line: string) { text.push(line); },
  };
  Object.defineProperty(globalThis,'document',{ configurable:true, value:{ createElement:()=>({ getContext:()=>ctx }) } });
  t.after(()=>{ if (prior) Object.defineProperty(globalThis,'document',prior); else Reflect.deleteProperty(globalThis,'document'); });
  const camera = new PerspectiveCamera(60, 568/320, .1, 500);
  camera.position.set(0,2,-6);
  const boxes:number[]=[];
  const g = {time:0, scene:new Scene(), camera, renderer:{height:320},
    hud:{viewWidth:568, reserveReadout:(...box:number[])=>boxes.push(...box)}};
  const meter = rangeMeter(g as unknown as Game, 0, 2, 8);
  for (let i=0;i<10;i++) {
    g.time = i/40;
    meter.record(10,i === 0); meter.update(.025);
  }
  assert.equal(draws,6);
  assert.deepEqual(text.slice(2),['20','10','PRACTICE','HITS 10','TOTAL 100','BEST 10','CRIT 10%']);
  g.time=5; meter.update(4.775);
  assert.equal(draws,6);
  g.time=5.05; meter.update(.05); assert.equal(text[2],'16');
  g.time=5.3; meter.update(.25); assert.equal(text[2],'0');
  assert.equal(text[3],'10'); assert.equal(text[6],'TOTAL 100');
  g.time=20; meter.update(14.7); assert.equal(draws,8);
  const center = new Vector3(0,1,5.4);
  assert.ok(meter.behind(center));
  camera.lookAt(0,2,8);
  camera.updateMatrixWorld();
  meter.reserve();
  assert.equal(boxes.length,4);
  assert.equal(Math.round(boxes[0]),284);
  assert.equal(Math.round(boxes[1]-boxes[3]/2),160);
  const plate={x:361,y:166,w:112,h:16,sc:1,marked:false,compact:false,canShift:false};
  assert.equal(reservePlate(plate,0,0,568,320,[],[]),1);
  assert.equal(reservePlate(plate,0,0,568,320,[],boxes),0,'edge of name would obscure the score');
  camera.lookAt(0,2,-10);
  camera.updateMatrixWorld();
  meter.reserve();
  assert.equal(boxes.length,4,'no invisible obstruction when facing away');
  g.camera.position.x = 20; assert.ok(!meter.behind(center));
  g.camera.position.set(0,2,11); assert.ok(!meter.behind(center));
  camera.lookAt(0,2,8);
  camera.updateMatrixWorld();
  meter.reserve();
  assert.equal(boxes.length,4,'no reservation behind the board');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ExposureMeter } from '../src/gfx/exposure';

const bounds = {key:.18,top:.6,lo:.8,hi:1.14};

test('light metering on the play path never reads the GPU or samples its own destination', () => {
  const m = new ExposureMeter(), scene = new THREE.Texture();
  const gl = new Proxy({} as THREE.WebGLRenderer, { get(_,key) { throw Error(String(key)); } });
  const samples: number[] = [], fresh: number[] = [];
  const history = new Set<THREE.Texture>();
  for (let i=0; i<32; i++) {
    const previous = m.texture;
    let visible: THREE.Texture | undefined;
    m.lock = i === 9 ? .92 : null;
    m.update(gl, (mat,rt) => {
      if (mat === m.material) {
        assert.equal(mat.uniforms.tMap.value,scene);
        assert.deepEqual([rt.width,rt.height],[16,32]);
        samples.push(i);
        return;
      }
      assert.equal(mat,m.adapt);
      const u = mat.uniforms;
      assert.equal(u.pinned.value,m.lock ?? -1);
      assert.equal(u.tEye.value,i ? previous : null);
      assert.equal(u.initial.value,!i);
      if (u.fresh.value) fresh.push(i);
      assert.notEqual(u.tEye.value,rt.texture);
      assert.notEqual(u.tCells.value,rt.texture);
      assert.deepEqual([rt.width,rt.height],[4,1]);
      history.add(rt.texture);
      visible = rt.texture;
    },scene,1,bounds,i/32,1/60);
    assert.equal(visible,m.texture);
  }
  assert.equal(history.size,2);
  assert.deepEqual(samples,[0,8,16,24]);
  assert.deepEqual(fresh,[1,9,17,25]);
  m.dispose(); scene.dispose();
});

test('explicit diagnostics make one copy per frame and reset cleanly when disabled', () => {
  const m = new ExposureMeter(), scene = new THREE.Texture();
  let reads = 0;
  const gl = {readRenderTargetPixels(target: THREE.WebGLRenderTarget,x:number,y:number,w:number,h:number,data:Uint8Array) {
    assert.equal(target.texture,m.texture);
    const bits = new DataView(data.buffer);
    for (let i=0;i<4;i++) bits.setFloat32(i*4,.5+i+reads,true);
    reads++;
  }} as THREE.WebGLRenderer;
  const run = () => m.update(gl, () => {},scene,1,bounds,0,1/60);
  run();
  assert.deepEqual([m.eye,m.seen,m.seenTop,m.target],[.5,1.5,2.5,3.5]);
  assert.equal(reads,1);
  m.enabled = false;
  m.update(gl, () => assert.fail(),scene,1,bounds,0,1/60);
  assert.deepEqual([m.eye,m.seen,m.seenTop,m.target],[1,0,0,1]);
  m.enabled = true; run();
  assert.equal(m.eye,1.5);
  assert.equal(reads,2);
  m.dispose(); scene.dispose();
});

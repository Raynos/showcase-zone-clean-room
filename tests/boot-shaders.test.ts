import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../src/gfx/renderer';

test('world warm-up links the actual colour pass, restores the target and surfaces errors', () => {
  const scene = {}, camera = {}, main = {};
  for (const previous of [null, {}]) for (const fail of [false, true]) {
    let target: object | null = previous, calls = 0;
    const gl = {
      getRenderTarget: () => target,
      setRenderTarget(next: object | null) { target = next; },
      compile(s: object, c: object) {
        ++calls;
        assert.equal(target, main);
        assert.equal(s, scene);
        assert.equal(c, camera);
        if (fail) throw Error('bad shader fixture');
      },
    };
    const warm = () => Renderer.prototype.prepareWorld.call({ gl, rtMain: main } as any, scene as any, camera as any);
    if (fail) assert.throws(warm, /bad shader fixture/); else warm();
    assert.equal(calls, 1);
    assert.equal(target, previous);
  }
});

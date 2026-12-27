import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadModelPaint, openDoorPaint } from '../src/gfx/paint-stream';

test('a door may warm its boss once from the original response, never delaying travel or replacing a live upload', async t => {
  const replace = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(() => { if (before) Object.defineProperty(globalThis,key,before); else Reflect.deleteProperty(globalThis,key); });
    Object.defineProperty(globalThis,key,{configurable:true,value});
  };
  let fetched = 0, decoded = 0, closed = 0;
  const response = new Blob(['model']);
  replace('window',{chrome:{}});
  replace('navigator',{vendor:'Google Inc.'});
  replace('document',{hidden:false});
  replace('requestAnimationFrame',(next:()=>void)=>queueMicrotask(next));
  replace('fetch',async()=>{ fetched++; return {ok:true, blob:async()=>response}; });
  t.mock.method(THREE.ImageLoader.prototype,'loadAsync',async()=>({width:2048,height:2048}));
  for (const scenario of ['clear','draw wins','fade over','lost context','resident','unsupported','late','decode error']) {
    const counts = [fetched,decoded,closed];
    let bands=0, privateReleased=0, published=0, active=true;
    replace('createImageBitmap',async (blob:Blob) => {
      assert.equal(blob,response);
      decoded++;
      if (scenario==='decode error') throw Error('Unsupported decode');
      if (scenario==='late') active=false;
      return {width:2048,height:2048,close(){ closed++; }};
    });
    const map = await loadModelPaint('boss.webp',true,true);
    if (scenario==='unsupported') map.flipY = true;
    assert.equal(fetched,counts[0]+1);
    assert.equal(decoded,counts[1]);
    const original = map.image, old = map.source;
    const renderer = {
      capabilities:{maxTextureSize:4096},
      properties:{has:()=>scenario==='resident'||(scenario==='draw wins'&&bands>0)},
      getContext:()=>({isContextLost:()=>scenario==='lost context'&&bands>0}),
      initTexture(tex:THREE.Texture) {
        if (tex===map) published++;
        else tex.addEventListener('dispose',()=>{privateReleased++;});
      },
      copyTextureToTexture() {
        bands++;
        if (scenario==='fade over') active=false;
      },
    } as unknown as THREE.WebGLRenderer;
    await openDoorPaint(map,renderer,()=>active);
    await openDoorPaint(map,renderer,()=>true);
    const win = scenario==='clear', partial = ['draw wins','lost context','fade over'].includes(scenario);
    assert.equal(fetched,counts[0]+1,scenario);
    assert.equal(decoded-counts[1],scenario==='resident'?0:1,scenario);
    assert.equal(closed-counts[2],['resident','decode error'].includes(scenario)?0:1,scenario);
    assert.equal(bands,win?4:partial?1:0,scenario);
    assert.equal(privateReleased,Number(win||partial),scenario);
    assert.equal(published,Number(win),scenario);
    assert.equal(map.source===old,!win,scenario);
    assert.equal(map.image,original,scenario);
    assert.equal(map.source.dataReady,true,scenario);
  }
});

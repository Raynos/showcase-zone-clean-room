import { DataTexture, WebGLRenderTarget, NearestFilter } from 'three';
import { ExposureMeter } from '/src/gfx/exposure.ts';

// Run once in a Vite developer game. The synchronous reads in this comparison
// are deliberate. Time normal play separately, with this module unloaded.
export function compareMeter(game) {
  const r = game.renderer, gl = r.gl, meter = new ExposureMeter();
  const pixels = new Uint8Array(16*32*4), tex = new DataTexture(pixels,16,32);
  tex.minFilter = tex.magFilter = NearestFilter;
  const oldTarget = gl.getRenderTarget(), saved = r.fsMesh.material;
  const u = r.mFinal.uniforms, old = [u.uBase.value,u.tEye.value,u.uAdapt.value];
  const image = new WebGLRenderTarget(256,144,{depthBuffer:false});
  const a = new Uint8Array(256*144*4), b = a.slice();
  let mean=0, top=0, target=1, eye=1, max=0, peak=0, changed=0, total=0, seed=8713;
  const cells = new Uint8Array(pixels.length);
  const extrema=[Infinity,-Infinity];
  function compare(actual,expected) {
    const error=Math.abs(actual-expected)/Math.max(expected,1e-6);
    if (!(error<1e-5)) throw Error(JSON.stringify({actual,expected,error}));
    max=Math.max(error,max);
  }
  function draw(m,t) { r.pass(m,t); }
  function read(source, buffer) {gl.readRenderTargetPixels(source,0,0,source.width,source.height,buffer);}
  try {
    const frames = 320;
    for(let i=0; i<frames; i++) {
      const group = i>>3, hold = (group%6)/5, base = .57 + (group%9)*.11;
      const bounds={key:.18,top:.7,lo:.61,hi:1.45};
      const dt = [1/60,1/30,1/120,1/45,.05][i%5];
      if(i%8===0) {
        for(let j=0;j<512;j++) {
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const n = group%8;
          const v = n===0 ? 0 : n===1 ? 255 : n===2 ? (j<64 ? 219:2) : n===3 ? 18 : n===4 ? j%256 :
            n===5 ? (j%5===0 ? 246:105) : n===6 ? (seed>>>30) : (seed>>>24);
          pixels.fill(v,j*4,j*4+4);
        }
        tex.needsUpdate = true;
      }
      if(i%8===1) {
        const logs=[];
        let sum=0;
        for(let j=0;j<512;j++) {
          const log=(cells[j*4]/255)*14-10;
          sum+=log*(j%16>=4 && j%16<12 && j>=128 && j<384 ? 2 : 1);
          logs.push(Math.fround(log));
        }
        mean=2**(sum/640);
        top=2**(logs.sort((a,b)=>b-a).slice(0,64).reduce((x,y)=>x+y,0)/64);
      }
      meter.time = group%3===0 ? .25:.75;
      meter.lock = i>=89 && i<=101 ? .85 : null;
      if(mean>0) {
        const anchor=Math.min(Math.max(eye,.9),1.12);
        const lo=bounds.lo+(anchor-bounds.lo)*hold, hi=bounds.hi+(anchor-bounds.hi)*hold;
        target=Math.min(hi,Math.max(lo,Math.min(bounds.key/(mean*base),bounds.top/(top*base))));
      }
      const rate=(target<eye?1.5:1)*(1.05/Math.max(meter.time,.05));
      eye=meter.lock??(eye+(target-eye)*Math.min(1,dt*rate));
      meter.update(gl,draw,group%10===9?r.rtMain.texture:tex,base,bounds,hold,dt);
      if(i%8===0) read(meter.rt,cells);
      compare(meter.seen,mean);
      compare(meter.seenTop,top);
      compare(meter.target,target);
      compare(meter.eye,eye);
      extrema[0]=Math.min(extrema[0],eye);
      extrema[1]=Math.max(extrema[1],eye);
      if(i%10===2) {
        u.uAdapt.value=true;u.tEye.value=meter.texture;u.uBase.value=old[0];
        r.pass(r.mFinal,image);read(image,a);
        u.uAdapt.value=false;u.uBase.value=old[0]*eye;
        r.pass(r.mFinal,image);read(image,b);
        for(let j=0;j<a.length;j++) {
          const delta=Math.abs(a[j]-b[j]);
          if(delta)changed++;
          if(delta>peak)peak=delta;
        }
        total+=a.length;
      }
    }
    const error=gl.getContext().getError();
    if(error || peak>1) throw Error(JSON.stringify({error,peak,changed}));
    return {frames,max,extrema,peak,changed,total,error};
  } finally {
    gl.setRenderTarget(oldTarget);r.fsMesh.material=saved;
    [u.uBase.value,u.tEye.value,u.uAdapt.value]=old;
    meter.dispose();image.dispose();tex.dispose();
  }
}

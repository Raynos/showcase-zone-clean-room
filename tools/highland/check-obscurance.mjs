// Check the half-size cavity pass using a flat wall and a shallow raised panel
// at known eye depths. Exercise the production shader, including a resize.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

async function sample() {
  const g = window.game, r = g.renderer;
  const camera = g.camera;
  const mat = r.mObscurance, t = r.rtObscurance;
  if (!t) return { enabled: false };
  const w=r.rtMain.width, h=r.rtMain.height;
  const data = new Float32Array(w*h);
  const panelStart = Math.floor(w*.44), panelEnd = Math.ceil(w*.62);
  const near = camera.near, far = camera.far;
  function windowDepth(z) { return far*(z-near)/(z*(far-near)); }
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const inPanel = x>=panelStart && x<panelEnd && y>.30*h && y<.70*h;
    data[y*w+x] = y>.82*h ? 1 : windowDepth(inPanel?2.91:3);
  }
  const reference = g.rain.cover.texture;
  const depth = new reference.constructor(data,w,h,reference.format,reference.type);
  depth.needsUpdate = true;
  const uniforms = mat.uniforms;
  uniforms.uPixel.value.set(1/w,1/h);
  uniforms.uClip.value.set(near,far);
  uniforms.uHalfFrustum.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
  uniforms.tDepth.value = depth;
  r.pass(mat,t);
  // Read through the colour buffer. WebGL implementations differ in which
  // readPixels format/type pairs they accept for two-channel float targets.
  const display = r.mDown.clone();
  display.fragmentShader = `varying vec2 vUv; uniform sampler2D tMap;
    void main(){gl_FragColor=vec4(texture2D(tMap,vUv).rrr,1.);}`;
  display.uniforms.tMap.value = t.texture;
  r.pass(display,null);
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(r.canvas,0,0,w,h);
  const raw=ctx.getImageData(0,0,w,h).data;
  display.dispose();
  function obscured(x,y) {
    return raw[(Math.floor((1-y)*h)*w + Math.floor(x*w))*4]/255;
  }
  const edge = [];
  for (let y=.37; y<.64; y+=.02) {
    for(let i=1;i<=3;i++) edge.push(obscured(panelStart/w-i/t.width,y));
  }
  uniforms.tDepth.value=r.rtMain.depthTexture;
  depth.dispose();
  r.gl.setRenderTarget(null);
  return { enabled:true, size:[t.width,t.height], sky:obscured(.5,.9), wall:obscured(.15,.5),
    face:obscured(.53,.50), contact:Math.max(...edge), mean:edge.reduce((a,b)=>a+b,0)/edge.length };
}

const session = process.env.MEDIA_SESSION || 'highland-obscurance';
const page = await connect(browserUrl(session));
try {
  for (const [w,h,q] of [[874,402,'medium'],[402,874,'high'],[402,874,'low']]) {
    await page.viewport(w,h,1);
    await page.open((process.argv[2] || 'http://localhost:5534')+'/?dev&nosw&q='+q);
    for(let i=0;i<300 && !await page.eval('!!window.game?.started');i++) await new Promise(r=>setTimeout(r,200));
    const result = await page.eval('('+sample+')()');
    console.log(q, w,h,result);
    if (q==='low') assert.equal(result.enabled,false);
    else {
      assert(result.enabled && result.sky===0 && result.wall<.004 && result.face<.004);
      assert(result.contact>.02 && result.mean>.006);
    }
  }
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}

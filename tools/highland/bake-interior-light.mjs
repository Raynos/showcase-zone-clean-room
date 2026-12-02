// Bake linear scene radiance into the room reflections from a running Vite game.
// node tools/highland/bake-interior-light.mjs http://localhost:5197 public/tex
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { browserUrl, connect } from '../media/cdp.mjs';

const base = process.argv[2] || 'http://localhost:5197';
const output = resolve(process.argv[3] || 'public/tex');
const session = process.env.MEDIA_SESSION || 'interior-light-bake';
const page = await connect(browserUrl(session));
const rooms = [
  { id: 'vault-works', interior: 'vault', position: [200,-66,11] },
  { id: 'vault-exam', interior: 'vault', position: [200,-49,-65] },
  { id: 'titan-hall', interior: 'arena', position: [80,-174,-138] },
];

// Each scan line is four separately encoded channels, as required by Radiance RGBE.
function radiance(width, height, pixels) {
  const bytes = [];
  for (let y = 0; y < height; y++) {
    bytes.push(2, 2, width >> 8, width & 255);
    for (let channel = 0; channel < 4; channel++) {
      const value = x => pixels[(y*width+x)*4+channel];
      let x = 0;
      while (x < width) {
        let run = 1;
        while (run < 127 && x+run < width && value(x+run) === value(x)) run++;
        if (run >= 4) { bytes.push(128+run, value(x)); x += run; continue; }
        const start = x++;
        while (x < width && x-start < 128) {
          if (x+3 < width && value(x) === value(x+1) && value(x) === value(x+2) && value(x) === value(x+3)) break;
          x++;
        }
        bytes.push(x-start);
        for (let i=start; i<x; i++) bytes.push(value(i));
      }
    }
  }
  const header = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+height+' +X '+width+'\n';
  return Buffer.concat([Buffer.from(header), Buffer.from(bytes)]);
}

async function capture(G, g, room) {
  const module = performance.getEntriesByType('resource').find(e=>e.name.includes('/deps/three.js'))?.name;
  const THREE = await import(module || '/node_modules/.vite/deps/three.js');
  G.level(20);
  if (room.interior === 'vault') g.hooks.enterVault(); else g.hooks.enterArena();
  await G.until(()=>g.interior === room.interior && !g.travelling, 1200);
  G.god();
  const [x,y,z] = room.position;
  g.player.teleport(x,room.interior==='arena' ? -180 : z < -42 ? -54 : -70,z,0);
  await G.frames(150);
  g.player.root.visible = false;
  for (const mob of g.mobs.list) mob.rig.root.visible = false;
  g.env.sky.mesh.visible = false;
  g.scene.environment = null;
  const gl = g.renderer.gl;
  const size = 128, half = new Uint16Array(size*size*4);
  const target = new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType, colorSpace:THREE.LinearSRGBColorSpace});
  const camera = new THREE.PerspectiveCamera(90,1,.12,155);
  camera.position.set(x,y,z);
  const faces = [];
  for (const [axis, up] of [
    [[1,0,0],[0,1,0]], [[-1,0,0],[0,1,0]], [[0,1,0],[0,0,1]],
    [[0,-1,0],[0,0,1]], [[0,0,1],[0,1,0]], [[0,0,-1],[0,1,0]],
  ]) {
    const forward = new THREE.Vector3(...axis);
    camera.up.set(...up); camera.lookAt(camera.position.clone().add(forward)); camera.updateMatrixWorld(true);
    g.chunks.update(camera,size,160);
    gl.setRenderTarget(target); gl.clear(); gl.render(g.scene,camera);
    gl.readRenderTargetPixels(target,0,0,size,size,half);
    faces.push({forward, right:forward.clone().cross(camera.up), up:camera.up.clone(),
      pixels:Float32Array.from(half,n=>THREE.DataUtils.fromHalfFloat(n))});
  }
  gl.setRenderTarget(null); target.dispose();
  const width=256, height=128, bytes=new Uint8Array(width*height*4);
  const dir = new THREE.Vector3();
  let max=0, energy=0;
  for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
    const theta=((i+.5)/width-.5)*2*Math.PI, phi=(.5-(j+.5)/height)*Math.PI;
    dir.set(Math.cos(theta)*Math.cos(phi),Math.sin(phi),Math.sin(theta)*Math.cos(phi));
    let plane, dot=-1;
    for(const f of faces){const d=dir.dot(f.forward); if(d>dot){dot=d;plane=f;}}
    const index=t=>Math.max(0,Math.min(size-1,Math.floor(size*(.5+.5*t/dot))));
    const k=4*(index(dir.dot(plane.right))+size*index(dir.dot(plane.up)));
    const peak=Math.max(plane.pixels[k],plane.pixels[k+1],plane.pixels[k+2]);
    if(!(peak>1e-10)) continue;
    const exponent=Math.floor(Math.log2(peak))+1, scale=256/2**exponent, o=4*(j*width+i);
    for(let c=0;c<3;c++) bytes[o+c]=Math.min(255,Math.floor(plane.pixels[k+c]*scale));
    bytes[o+3]=128+exponent;
    max=Math.max(max,peak);energy+=peak;
  }
  window.interiorBake={width,height,max,mean:energy/(width*height),pixels:Array.from(bytes)};
}

try {
  mkdirSync(output,{recursive:true});
  await page.viewport(480,480,1);
  await page.initScript(readFileSync('tools/golden/init.js','utf8'));
  for(const room of rooms) {
    await page.open(base.replace(/\/$/,'')+'/?dev&golden&nosw&q=high');
    await page.eval(readFileSync('tools/golden/lib.js','utf8'));
    await page.eval('GOLDEN.scenes=[{name:"probe",hour:13,setup:(G,g)=>('+capture+')(G,g,'+JSON.stringify(room)+')}];GOLDEN.start("probe")');
    for(let i=0;i<500 && await page.eval('GOLDEN.status')==='running';i++) await new Promise(r=>setTimeout(r,180));
    assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
    const {width,height,max,mean,pixels}=await page.eval('interiorBake');
    assert(max>0.2 && mean>0.006 && Number.isFinite(mean),'Empty HDR probe');
    writeFileSync(resolve(output,room.id+'-radiance.hdr'),radiance(width,height,pixels));
    console.log(room.id,{max,mean});
  }
} finally {
  page.close(); spawnSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
